export const STATUS_PENGGUNA_VALID = [
  "Mahasiswa",
  "Fresh Graduate",
  "Pekerja Muda",
] as const;

export const TUJUAN_UTAMA_VALID = [
  "Percakapan sehari-hari",
  "Diskusi & kerja kelompok",
  "Presentasi",
  "Public speaking & organisasi",
] as const;

export const CONSENT_DOC_VERSION = "v1.4";

export type HasilValidasiAgeGate =
  | { valid: true; tahunLahir: number; isAdult: true }
  | { valid: false; message: string };

export type HasilValidasiConsentRegistrasi =
  | { valid: true }
  | { valid: false; message: string };

/**
 * Mengembalikan tahun kalender saat ini berdasarkan zona waktu WIB (UTC+7).
 */
export function tahunBerjalanWib(): number {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).getUTCFullYear();
}

/**
 * Validasi Age Gate 18+ di sisi server berbasis tahun lahir (minimisasi data).
 * Menolak nilai non-integer, usia di bawah 18 tahun, dan tahun di luar batas wajar.
 */
export function validasiTahunLahirAgeGate(
  tahunLahir: unknown
): HasilValidasiAgeGate {
  if (typeof tahunLahir !== "number" || !Number.isInteger(tahunLahir)) {
    return {
      valid: false,
      message: "Tahun lahir harus berupa bilangan bulat.",
    };
  }

  const tahunBerjalan = tahunBerjalanWib();
  if (tahunBerjalan - tahunLahir < 18) {
    return {
      valid: false,
      message:
        "TAMPIL hanya untuk pengguna berusia 18 tahun ke atas, sehingga pendaftaran tidak dapat dilanjutkan dan data kamu tidak disimpan.",
    };
  }

  if (tahunLahir < tahunBerjalan - 100) {
    return {
      valid: false,
      message:
        "Tahun lahir tidak valid. Periksa kembali tahun lahir kamu.",
    };
  }

  return { valid: true, tahunLahir, isAdult: true };
}

/**
 * Memastikan ketiga persetujuan (terms, voice, ai) dikirim bernilai boolean true
 * secara eksplisit tanpa nilai bawaan true.
 */
export function validasiTigaConsentRegistrasi(
  consents: unknown
): HasilValidasiConsentRegistrasi {
  if (typeof consents !== "object" || consents === null) {
    return {
      valid: false,
      message:
        "Ketiga persetujuan (syarat & privasi, perekaman suara, dan pemrosesan AI pihak ketiga) wajib disetujui untuk mendaftar.",
    };
  }

  const record = consents as Record<string, unknown>;
  if (
    record.terms !== true ||
    record.voice !== true ||
    record.ai !== true
  ) {
    return {
      valid: false,
      message:
        "Ketiga persetujuan (syarat & privasi, perekaman suara, dan pemrosesan AI pihak ketiga) wajib disetujui untuk mendaftar.",
    };
  }

  return { valid: true };
}
