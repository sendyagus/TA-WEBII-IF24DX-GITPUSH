import { NextResponse } from "next/server";
import type { AdminUser } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import { normalizeKeyPoints } from "@/lib/api-normalizers";
import {
  parsePayload,
  ValidationError,
  type LessonData,
  type MaterialData,
  type QuizQuestionData,
  type UnitData,
  type CaseStudyData,
} from "@/lib/admin-content-validation";

// Helper bersama untuk CRUD konten admin.
// Resource yang didukung: case-studies, units, lessons, materials, quiz-questions.
export const ADMIN_RESOURCES = [
  "case-studies",
  "units",
  "lessons",
  "materials",
  "quiz-questions",
] as const;
export type AdminResource = (typeof ADMIN_RESOURCES)[number];

export const RESOURCE_LABEL: Record<AdminResource, string> = {
  "case-studies": "Studi kasus",
  units: "Unit",
  lessons: "Lesson",
  materials: "Materi",
  "quiz-questions": "Soal kuis",
};

export function isAdminResource(value: string): value is AdminResource {
  return (ADMIN_RESOURCES as readonly string[]).includes(value);
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, message, data: null }, { status });
}

export function jsonOk(message: string, data: unknown, status = 200) {
  return NextResponse.json({ success: true, message, data }, { status });
}

/** Kembalikan admin yang sedang masuk, atau respons 401 siap kirim. */
export async function requireAdmin(): Promise<
  | { admin: AdminUser; response: null }
  | { admin: null; response: NextResponse }
> {
  const admin = await getSessionAdmin();
  if (!admin) {
    return {
      admin: null,
      response: jsonError(
        "Sesi admin tidak ditemukan atau sudah berakhir. Silakan masuk kembali.",
        401
      ),
    };
  }
  return { admin, response: null };
}

export async function readJsonBody(
  req: Request
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return null;
    }
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Cek FK tujuan ada; kembalikan pesan error bila tidak. */
async function checkForeignKeys(
  resource: AdminResource,
  data: ReturnType<typeof parsePayload>
): Promise<string | null> {
  if (resource === "lessons") {
    const unit = await prisma.unit.findUnique({
      where: { id: (data as LessonData).unitId },
      select: { id: true },
    });
    if (!unit) return "Unit yang dipilih tidak ditemukan. Muat ulang data lalu coba lagi.";
  }
  if (resource === "quiz-questions") {
    const material = await prisma.learningMaterial.findUnique({
      where: { id: (data as QuizQuestionData).materialId },
      select: { id: true, tipe: true },
    });
    if (!material)
      return "Materi kuis yang dipilih tidak ditemukan. Muat ulang data lalu coba lagi.";
    if (material.tipe !== "KUIS")
      return "Soal hanya bisa ditambahkan ke materi bertipe Kuis.";
  }
  if (resource === "materials") {
    const lesson = await prisma.lesson.findUnique({
      where: { id: (data as MaterialData).lessonId },
      select: { id: true },
    });
    if (!lesson)
      return "Lesson yang dipilih tidak ditemukan. Muat ulang data lalu coba lagi.";
  }
  return null;
}


/** Cegah nama/judul dobel (tidak peka huruf besar-kecil) di lingkupnya. */
async function checkDuplicateName(
  resource: AdminResource,
  data: ReturnType<typeof parsePayload>,
  excludeId?: string
): Promise<string | null> {
  const notSelf = excludeId ? { id: { not: excludeId } } : {};
  if (resource === "units") {
    const dup = await prisma.unit.findFirst({
      where: { nama: { equals: (data as UnitData).nama, mode: "insensitive" }, ...notSelf },
      select: { id: true },
    });
    if (dup) return "Nama unit tersebut sudah dipakai unit lain. Gunakan nama yang berbeda.";
  }
  if (resource === "lessons") {
    const d = data as LessonData;
    const dup = await prisma.lesson.findFirst({
      where: {
        unitId: d.unitId,
        judul: { equals: d.judul, mode: "insensitive" },
        ...notSelf,
      },
      select: { id: true },
    });
    if (dup)
      return "Judul lesson tersebut sudah dipakai lesson lain di unit yang sama. Gunakan judul yang berbeda.";
  }
  if (resource === "materials") {
    const d = data as MaterialData;
    const dup = await prisma.learningMaterial.findFirst({
      where: {
        lessonId: d.lessonId,
        judul: { equals: d.judul, mode: "insensitive" },
        ...notSelf,
      },
      select: { id: true },
    });
    if (dup)
      return "Judul materi tersebut sudah dipakai materi lain di lesson yang sama. Gunakan judul yang berbeda.";
  }
  return null;
}

/** Materi Kuis terbit wajib punya minimal 3 soal terbit (kuis 3-5 soal). */
async function checkQuizPublish(
  resource: AdminResource,
  data: ReturnType<typeof parsePayload>,
  id?: string
): Promise<string | null> {
  if (resource !== "materials") return null;
  const d = data as MaterialData;
  if (d.tipe !== "KUIS" || d.status !== "PUBLISHED") return null;
  const jumlah = id
    ? await prisma.quizQuestion.count({
        where: { materialId: id, status: "PUBLISHED" },
      })
    : 0;
  if (jumlah < 3) {
    return `Materi Kuis yang diterbitkan wajib punya minimal 3 soal berstatus Published (sekarang ${jumlah}). Simpan sebagai Draft, tambahkan soalnya, lalu terbitkan.`;
  }
  return null;
}

/** Soal terbit materi Kuis yang sudah terbit tidak boleh turun di bawah 3. */
async function checkQuizQuestionChange(
  questionId: string,
  next?: QuizQuestionData
): Promise<string | null> {
  const existing = await prisma.quizQuestion.findUnique({
    where: { id: questionId },
    select: { materialId: true, status: true, material: { select: { status: true, judul: true } } },
  });
  if (!existing || existing.material.status !== "PUBLISHED") return null;
  const tetapTerbit =
    next && next.materialId === existing.materialId && next.status === "PUBLISHED";
  if (existing.status !== "PUBLISHED" || tetapTerbit) return null;
  const jumlah = await prisma.quizQuestion.count({
    where: { materialId: existing.materialId, status: "PUBLISHED" },
  });
  if (jumlah - 1 < 3) {
    return `Soal ini tidak bisa diturunkan/dipindah/dihapus karena materi kuis "${existing.material.judul}" yang terbit wajib punya minimal 3 soal Published (sekarang ${jumlah}). Turunkan dulu status materinya atau tambahkan soal pengganti.`;
  }
  return null;
}

/** Materi yang sudah punya soal tidak boleh diganti tipenya dari Kuis. */
async function checkMaterialTypeChange(
  id: string,
  data: MaterialData
): Promise<string | null> {
  if (data.tipe === "KUIS") return null;
  const jumlahSoal = await prisma.quizQuestion.count({
    where: { materialId: id },
  });
  if (jumlahSoal > 0) {
    return `Tipe materi ini tidak bisa diganti karena sudah punya ${jumlahSoal} soal kuis. Hapus dulu soalnya, atau buat materi baru dengan tipe yang diinginkan.`;
  }
  return null;
}

function serialize(resource: AdminResource, row: Record<string, unknown>) {
  if (resource === "case-studies") {
    return { ...row, keyPoints: normalizeKeyPoints(row.keyPoints) };
  }
  return row;
}

// --- Pemetaan error Prisma --------------------------------------------------

function prismaErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

export function mapPrismaError(
  error: unknown,
  resource: AdminResource,
  action: "buat" | "ubah" | "hapus"
) {
  const label = RESOURCE_LABEL[resource];
  const code = prismaErrorCode(error);

  if (code === "P2002") {
    const detail =
      resource === "units"
        ? "Urutan unit tersebut sudah dipakai unit lain. Gunakan nomor urutan yang berbeda."
        : resource === "lessons"
          ? "Urutan lesson tersebut sudah dipakai lesson lain di unit yang sama. Gunakan nomor urutan yang berbeda."
          : "Data dengan nilai unik yang sama sudah ada.";
    return jsonError(detail, 409);
  }
  if (code === "P2003" || code === "P2014") {
    return jsonError(
      action === "hapus"
        ? `${label} ini masih dipakai data lain sehingga tidak bisa dihapus. Hapus atau pindahkan data yang memakainya terlebih dahulu.`
        : "Data yang dirujuk (unit/lesson) tidak ditemukan atau masih terikat data lain.",
      409
    );
  }
  if (code === "P2025") {
    return jsonError(`${label} yang dimaksud tidak ditemukan.`, 404);
  }
  console.error(`Admin CRUD ${action} ${resource} gagal:`, error);
  return jsonError(
    `Gagal ${action} ${label.toLowerCase()} karena kesalahan server/database. Coba lagi nanti.`,
    500
  );
}

// --- Operasi CRUD -----------------------------------------------------------

export async function createResource(
  resource: AdminResource,
  body: Record<string, unknown>,
  adminId: string
) {
  let data: ReturnType<typeof parsePayload>;
  try {
    data = parsePayload(resource, body);
  } catch (error) {
    if (error instanceof ValidationError) return jsonError(error.message, 400);
    throw error;
  }

  try {
    const fkError = await checkForeignKeys(resource, data);
    if (fkError) return jsonError(fkError, 400);
    const dupError = await checkDuplicateName(resource, data);
    if (dupError) return jsonError(dupError, 409);
    const quizError = await checkQuizPublish(resource, data);
    if (quizError) return jsonError(quizError, 400);

    let created: Record<string, unknown>;
    switch (resource) {
      case "units":
        created = await prisma.unit.create({
          data: { ...(data as UnitData), createdById: adminId },
        });
        break;
      case "lessons":
        created = await prisma.lesson.create({
          data: { ...(data as LessonData), createdById: adminId },
        });
        break;
      case "materials":
        created = await prisma.learningMaterial.create({
          data: data as MaterialData,
        });
        break;
      case "quiz-questions":
        created = await prisma.quizQuestion.create({
          data: data as never,
        });
        break;
      case "case-studies":
        created = await prisma.caseStudy.create({
          data: { ...(data as CaseStudyData), keyPoints: (data as CaseStudyData).keyPoints as never, createdById: adminId },
        });
        break;
    }
    return jsonOk(
      `${RESOURCE_LABEL[resource]} berhasil dibuat.`,
      serialize(resource, created),
      201
    );
  } catch (error) {
    return mapPrismaError(error, resource, "buat");
  }
}

export async function updateResource(
  resource: AdminResource,
  id: string,
  body: Record<string, unknown>
) {
  let data: ReturnType<typeof parsePayload>;
  try {
    data = parsePayload(resource, body);
  } catch (error) {
    if (error instanceof ValidationError) return jsonError(error.message, 400);
    throw error;
  }

  try {
    const fkError = await checkForeignKeys(resource, data);
    if (fkError) return jsonError(fkError, 400);
    const dupError = await checkDuplicateName(resource, data, id);
    if (dupError) return jsonError(dupError, 409);
    const quizError = await checkQuizPublish(resource, data, id);
    if (quizError) return jsonError(quizError, 400);
    if (resource === "materials") {
      const tipeError = await checkMaterialTypeChange(id, data as MaterialData);
      if (tipeError) return jsonError(tipeError, 400);
    }
    if (resource === "quiz-questions") {
      const soalError = await checkQuizQuestionChange(id, data as QuizQuestionData);
      if (soalError) return jsonError(soalError, 400);
    }

    let updated: Record<string, unknown>;
    switch (resource) {
      case "units":
        updated = await prisma.unit.update({ where: { id }, data: data as UnitData });
        break;
      case "lessons":
        updated = await prisma.lesson.update({
          where: { id },
          data: data as LessonData,
        });
        break;
      case "materials":
        updated = await prisma.learningMaterial.update({
          where: { id },
          data: data as MaterialData,
        });
        break;
      case "quiz-questions":
        updated = await prisma.quizQuestion.update({
          where: { id },
          data: data as never,
        });
        break;
      case "case-studies":
        updated = await prisma.caseStudy.update({
          where: { id },
          data: data as CaseStudyData,
        });
        break;
    }
    return jsonOk(
      `${RESOURCE_LABEL[resource]} berhasil diperbarui.`,
      serialize(resource, updated)
    );
  } catch (error) {
    return mapPrismaError(error, resource, "ubah");
  }
}

export async function deleteResource(resource: AdminResource, id: string) {
  try {
    if (resource === "materials") {
      const tipeError = await checkMaterialTypeChange(id, data as MaterialData);
      if (tipeError) return jsonError(tipeError, 400);
    }
    if (resource === "quiz-questions") {
      const soalError = await checkQuizQuestionChange(id);
      if (soalError) return jsonError(soalError, 400);
    }
    if (resource === "units") {
      const jumlahLesson = await prisma.lesson.count({ where: { unitId: id } });
      if (jumlahLesson > 0) {
        return jsonError(
          `Unit ini masih punya ${jumlahLesson} lesson sehingga belum bisa dihapus. Hapus atau pindahkan lesson-nya terlebih dahulu.`,
          409
        );
      }
    }
    if (resource === "lessons") {
      const jumlahMateri = await prisma.learningMaterial.count({
        where: { lessonId: id },
      });
      if (jumlahMateri > 0) {
        return jsonError(
          `Lesson ini masih punya ${jumlahMateri} materi sehingga belum bisa dihapus. Hapus atau pindahkan materinya terlebih dahulu.`,
          409
        );
      }
    }
    switch (resource) {
      case "units":
        await prisma.unit.delete({ where: { id } });
        break;
      case "lessons":
        await prisma.lesson.delete({ where: { id } });
        break;
      case "materials":
        await prisma.learningMaterial.delete({ where: { id } });
        break;
      case "quiz-questions":
        await prisma.quizQuestion.delete({ where: { id } });
        break;
      case "case-studies":
        await prisma.caseStudy.delete({ where: { id } });
        break;
    }
    return jsonOk(`${RESOURCE_LABEL[resource]} berhasil dihapus.`, { id });
  } catch (error) {
    return mapPrismaError(error, resource, "hapus");
  }
}
