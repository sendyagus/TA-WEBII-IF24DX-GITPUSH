// Validasi payload CRUD konten admin (murni, tanpa database).
// Dipisah dari _shared.ts supaya aturan validasi bisa diuji terisolasi.

export type AdminContentResource =
  | "case-studies"
  | "units"
  | "lessons"
  | "materials"
  | "quiz-questions";

export const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "UNPUBLISHED"] as const;
const ASPECTS = [
  "KELANCARAN_JEDA",
  "KEBERSIHAN_UCAPAN",
  "TEMPO",
  "CAKUPAN_ISI",
  "STRUKTUR",
] as const;
const MATERIAL_TYPES = ["VIDEO", "ARTIKEL", "KUIS"] as const;

export type ContentStatus = (typeof CONTENT_STATUSES)[number];
export type AspectCI = (typeof ASPECTS)[number];
export type MaterialType = (typeof MATERIAL_TYPES)[number];

// --- Validasi field -------------------------------------------------------

export class ValidationError extends Error {}

function reqString(
  body: Record<string, unknown>,
  field: string,
  label: string,
  maxLength?: number
): string {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ValidationError(`Field "${label}" wajib diisi.`);
  }
  const trimmed = value.trim();
  if (maxLength !== undefined && trimmed.length > maxLength) {
    throw new ValidationError(
      `Field "${label}" maksimal ${maxLength} karakter.`
    );
  }
  return trimmed;
}

function optString(
  body: Record<string, unknown>,
  field: string,
  label: string,
  maxLength?: number
): string | null {
  const value = body[field];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new ValidationError(`Field "${label}" harus berupa teks.`);
  }
  const trimmed = value.trim();
  if (maxLength !== undefined && trimmed.length > maxLength) {
    throw new ValidationError(
      `Field "${label}" maksimal ${maxLength} karakter.`
    );
  }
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
    if (item.trim().length > 200) {
      throw new ValidationError(
        `Opsi jawaban ke-${index + 1} maksimal 200 karakter.`
      );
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

export type UnitData = { nama: string; konteks: string; urutan: number; status: ContentStatus };
export type LessonData = {
  unitId: string;
  judul: string;
  urutan: number;
  targetAspek: AspectCI;
  status: ContentStatus;
};
export type MaterialData = {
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
export type QuizQuestionData = {
  materialId: string;
  pertanyaan: string;
  opsi: unknown;
  jawabanBenar: number;
  penjelasan: string | null;
  status: ContentStatus;
};
export type CaseStudyData = {
  judul: string;
  konteks: string;
  kategori: string;
  difficulty: string;
  durasiMaks: number;
  promptBrief: string;
  keyPoints: unknown;
  status: ContentStatus;
};

export function parsePayload(resource: AdminContentResource, body: Record<string, unknown>) {
  switch (resource) {
    case "units":
      return {
        nama: reqString(body, "nama", "Nama unit", 120),
        konteks: reqString(body, "konteks", "Konteks", 120),
        urutan: reqInt(body, "urutan", "Urutan", 1, 100),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies UnitData;
    case "lessons":
      return {
        unitId: reqString(body, "unitId", "Unit"),
        judul: reqString(body, "judul", "Judul lesson", 120),
        urutan: reqInt(body, "urutan", "Urutan", 1, 100),
        targetAspek: reqEnum(body, "targetAspek", "Target aspek", ASPECTS),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies LessonData;
    case "materials": {
      const materi = {
        lessonId: reqString(body, "lessonId", "Lesson"),
        judul: reqString(body, "judul", "Judul materi", 120),
        tipe: reqEnum(body, "tipe", "Tipe materi", MATERIAL_TYPES),
        deskripsi: optString(body, "deskripsi", "Deskripsi", 500),
        contentUrl: optString(body, "contentUrl", "URL konten", 2048),
        isiArtikel: optString(body, "isiArtikel", "Isi artikel", 20000),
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
        pertanyaan: reqString(body, "pertanyaan", "Pertanyaan", 500),
        opsi: opsi,
        jawabanBenar,
        penjelasan: optString(body, "penjelasan", "Penjelasan", 1000),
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
        keyPoints: reqKeyPoints(body),
        status: reqEnum(body, "status", "Status", CONTENT_STATUSES),
      } satisfies CaseStudyData;
  }
}

