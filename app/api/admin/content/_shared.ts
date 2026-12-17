import { NextResponse } from "next/server";
import type { AdminUser, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import { normalizeKeyPoints } from "@/lib/api-normalizers";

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

const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "UNPUBLISHED"] as const;
const ASPECTS = [
  "KELANCARAN_JEDA",
  "KEBERSIHAN_UCAPAN",
  "TEMPO",
  "CAKUPAN_ISI",
  "STRUKTUR",
] as const;
const MATERIAL_TYPES = ["VIDEO", "ARTIKEL", "KUIS"] as const;

type ContentStatus = (typeof CONTENT_STATUSES)[number];
type AspectCI = (typeof ASPECTS)[number];
type MaterialType = (typeof MATERIAL_TYPES)[number];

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

// --- Validasi field -------------------------------------------------------

class ValidationError extends Error {}

function reqString(body: Record<string, unknown>, field: string, label: string): string {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ValidationError(`Field "${label}" wajib diisi.`);
  }
  return value.trim();
}

function optString(
  body: Record<string, unknown>,
  field: string,
  label: string
): string | null {
  const value = body[field];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new ValidationError(`Field "${label}" harus berupa teks.`);
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function reqInt(
  body: Record<string, unknown>,
  field: string,
  label: string,
  min: number,
  max?: number
): number {
  const value = body[field];
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isInteger(num) || num < min || (max !== undefined && num > max)) {
    throw new ValidationError(
      max !== undefined
        ? `Field "${label}" harus bilangan bulat antara ${min} dan ${max}.`
        : `Field "${label}" harus bilangan bulat minimal ${min}.`
    );
  }
  return num;
}

function reqEnum<T extends string>(
  body: Record<string, unknown>,
  field: string,
  label: string,
  allowed: readonly T[]
): T {
  const value = body[field];
  if (typeof value !== "string" || !(allowed as readonly string[]).includes(value)) {
    throw new ValidationError(
      `Field "${label}" wajib salah satu dari: ${allowed.join(", ")}.`
    );
  }
  return value as T;
}

function reqBoolean(
  body: Record<string, unknown>,
  field: string,
  label: string
): boolean {
  const value = body[field];
  if (typeof value !== "boolean") {
    throw new ValidationError(`Field "${label}" wajib diisi (true/false).`);
  }
  return value;
}

function reqKeyPoints(body: Record<string, unknown>) {
  const value = body.keyPoints;
  if (!Array.isArray(value) || value.length === 0) {
    throw new ValidationError(
      'Field "Poin kunci (keyPoints)" wajib berisi minimal satu poin.'
    );
  }
  return value.map((item, index) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw new ValidationError(`Poin kunci ke-${index + 1} tidak valid.`);
    }
    const record = item as Record<string, unknown>;
    if (typeof record.label !== "string" || record.label.trim() === "") {
      throw new ValidationError(`Label poin kunci ke-${index + 1} wajib diisi.`);
    }
    if (!Array.isArray(record.triggers)) {
      throw new ValidationError(
        `Kata pemicu (triggers) poin kunci ke-${index + 1} harus berupa daftar teks.`
      );
    }
    const triggers = record.triggers.map((t) => {
      if (typeof t !== "string" || t.trim() === "") {
        throw new ValidationError(
          `Kata pemicu poin kunci ke-${index + 1} tidak boleh kosong.`
        );
      }
      return t.trim();
    });
    return { label: record.label.trim(), triggers };
  });
}

function reqOpsi(body: Record<string, unknown>): string[] {
  const value = body.opsi;
  if (!Array.isArray(value) || value.length < 2 || value.length > 6) {
    throw new ValidationError(
      'Field "Opsi jawaban" wajib berisi 2 sampai 6 opsi.'
    );
  }
  const opsi = value.map((item, index) => {
    if (typeof item !== "string" || item.trim() === "") {
      throw new ValidationError(`Opsi jawaban ke-${index + 1} tidak boleh kosong.`);
    }
    return item.trim();
  });
  const seen = new Set(opsi.map((o) => o.toLowerCase()));
  if (seen.size !== opsi.length) {
    throw new ValidationError("Opsi jawaban tidak boleh ada yang sama persis.");
  }
  return opsi;
}

// --- Payload per resource (sudah tervalidasi, siap ke Prisma) --------------

type UnitData = { nama: string; konteks: string; urutan: number; status: ContentStatus };
type LessonData = {
  unitId: string;
  judul: string;
  urutan: number;
  targetAspek: AspectCI;
  status: ContentStatus;
};
type MaterialData = {
  lessonId: string;
  judul: string;
  tipe: MaterialType;
  deskripsi: string | null;
  contentUrl: string | null;
  isiArtikel: string | null;
  xpReward: number;
  isRequired: boolean;
  status: ContentStatus;
};
type QuizQuestionData = {
  materialId: string;
  pertanyaan: string;
  opsi: Prisma.InputJsonValue;
  jawabanBenar: number;
  penjelasan: string | null;
  status: ContentStatus;
};
type CaseStudyData = {
  judul: string;
  konteks: string;
  kategori: string;
  difficulty: string;
  durasiMaks: number;
  promptBrief: string;
  keyPoints: Prisma.InputJsonValue;
  status: ContentStatus;
};

function parsePayload(resource: AdminResource, body: Record<string, unknown>) {
  switch (resource) {
    case "units":
      return {
        nama: reqString(body, "nama", "Nama unit"),
        konteks: reqString(body, "konteks", "Konteks"),
        urutan: reqInt(body, "urutan", "Urutan", 1, 100),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies UnitData;
    case "lessons":
      return {
        unitId: reqString(body, "unitId", "Unit"),
        judul: reqString(body, "judul", "Judul lesson"),
        urutan: reqInt(body, "urutan", "Urutan", 1, 100),
        targetAspek: reqEnum(body, "targetAspek", "Target aspek", ASPECTS),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies LessonData;
    case "materials": {
      const materi = {
        lessonId: reqString(body, "lessonId", "Lesson"),
        judul: reqString(body, "judul", "Judul materi"),
        tipe: reqEnum(body, "tipe", "Tipe materi", MATERIAL_TYPES),
        deskripsi: optString(body, "deskripsi", "Deskripsi"),
        contentUrl: optString(body, "contentUrl", "URL konten"),
        isiArtikel: optString(body, "isiArtikel", "Isi artikel"),
        xpReward: reqInt(body, "xpReward", "XP reward", 0, 500),
        isRequired: reqBoolean(body, "isRequired", "Wajib dikerjakan"),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies MaterialData;
      // Materi terbit harus bisa dibuka mahasiswa: Video wajib URL valid,
      // Artikel wajib ada isinya. Draft boleh belum lengkap.
      if (materi.status === "PUBLISHED" && materi.tipe === "VIDEO") {
        if (!materi.contentUrl) {
          throw new ValidationError(
            "Materi Video yang diterbitkan wajib punya URL konten. Isi URL-nya atau simpan sebagai Draft."
          );
        }
        let url: URL;
        try {
          url = new URL(materi.contentUrl);
        } catch {
          throw new ValidationError(
            "URL konten materi Video tidak valid. Gunakan alamat lengkap, mis. https://..."
          );
        }
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          throw new ValidationError(
            "URL konten materi Video harus diawali http:// atau https://."
          );
        }
      }
      if (
        materi.status === "PUBLISHED" &&
        materi.tipe === "ARTIKEL" &&
        !materi.isiArtikel
      ) {
        throw new ValidationError(
          "Materi Artikel yang diterbitkan wajib punya isi artikel. Isi teksnya atau simpan sebagai Draft."
        );
      }
      return materi;
    }
    case "quiz-questions": {
      const opsi = reqOpsi(body);
      const jawabanBenar = reqInt(body, "jawabanBenar", "Jawaban benar", 0);
      if (jawabanBenar >= opsi.length) {
        throw new ValidationError(
          `Jawaban benar harus menunjuk salah satu dari ${opsi.length} opsi yang ada.`
        );
      }
      return {
        materialId: reqString(body, "materialId", "Materi kuis"),
        pertanyaan: reqString(body, "pertanyaan", "Pertanyaan"),
        opsi: opsi as unknown as Prisma.InputJsonValue,
        jawabanBenar,
        penjelasan: optString(body, "penjelasan", "Penjelasan"),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies QuizQuestionData;
    }
    case "case-studies":
      return {
        judul: reqString(body, "judul", "Judul studi kasus"),
        konteks: reqString(body, "konteks", "Konteks"),
        kategori: reqString(body, "kategori", "Kategori"),
        difficulty: reqString(body, "difficulty", "Tingkat kesulitan"),
        durasiMaks: reqInt(body, "durasiMaks", "Durasi maksimum (detik)", 30, 120),
        promptBrief: reqString(body, "promptBrief", "Prompt brief"),
        keyPoints: reqKeyPoints(body) as unknown as Prisma.InputJsonValue,
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies CaseStudyData;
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
      case "quiz-questions": {
      const opsi = reqOpsi(body);
      const jawabanBenar = reqInt(body, "jawabanBenar", "Jawaban benar", 0);
      if (jawabanBenar >= opsi.length) {
        throw new ValidationError(
          `Jawaban benar harus menunjuk salah satu dari ${opsi.length} opsi yang ada.`
        );
      }
      return {
        materialId: reqString(body, "materialId", "Materi kuis"),
        pertanyaan: reqString(body, "pertanyaan", "Pertanyaan"),
        opsi: opsi as unknown as Prisma.InputJsonValue,
        jawabanBenar,
        penjelasan: optString(body, "penjelasan", "Penjelasan"),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies QuizQuestionData;
    }
    case "case-studies":
        created = await prisma.caseStudy.create({
          data: { ...(data as CaseStudyData), createdById: adminId },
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
      case "quiz-questions": {
      const opsi = reqOpsi(body);
      const jawabanBenar = reqInt(body, "jawabanBenar", "Jawaban benar", 0);
      if (jawabanBenar >= opsi.length) {
        throw new ValidationError(
          `Jawaban benar harus menunjuk salah satu dari ${opsi.length} opsi yang ada.`
        );
      }
      return {
        materialId: reqString(body, "materialId", "Materi kuis"),
        pertanyaan: reqString(body, "pertanyaan", "Pertanyaan"),
        opsi: opsi as unknown as Prisma.InputJsonValue,
        jawabanBenar,
        penjelasan: optString(body, "penjelasan", "Penjelasan"),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies QuizQuestionData;
    }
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
      case "quiz-questions": {
      const opsi = reqOpsi(body);
      const jawabanBenar = reqInt(body, "jawabanBenar", "Jawaban benar", 0);
      if (jawabanBenar >= opsi.length) {
        throw new ValidationError(
          `Jawaban benar harus menunjuk salah satu dari ${opsi.length} opsi yang ada.`
        );
      }
      return {
        materialId: reqString(body, "materialId", "Materi kuis"),
        pertanyaan: reqString(body, "pertanyaan", "Pertanyaan"),
        opsi: opsi as unknown as Prisma.InputJsonValue,
        jawabanBenar,
        penjelasan: optString(body, "penjelasan", "Penjelasan"),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies QuizQuestionData;
    }
    case "case-studies":
        await prisma.caseStudy.delete({ where: { id } });
        break;
    }
    return jsonOk(`${RESOURCE_LABEL[resource]} berhasil dihapus.`, { id });
  } catch (error) {
    return mapPrismaError(error, resource, "hapus");
  }
}
