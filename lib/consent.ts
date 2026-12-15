import type { ConsentType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Gerbang consent untuk latihan komunikasi.
 *
 * Rekaman suara dan pemrosesan AI pihak ketiga (Groq Whisper untuk STT
 * dan LLM untuk penilaian) hanya boleh berjalan bila consent
 * VOICE_RECORDING dan THIRD_PARTY_AI sama-sama aktif. Consent aktif
 * ditentukan dari baris Consent TERBARU per tipe untuk pengguna sesi:
 * statusnya harus GRANTED. Baris lama yang GRANTED tidak berlaku lagi
 * bila baris yang lebih baru mencabutnya (REVOKED), dan sebaliknya.
 */

export const CONSENT_LATIHAN: readonly ConsentType[] = [
  "VOICE_RECORDING",
  "THIRD_PARTY_AI",
];

const LABEL_CONSENT: Record<string, string> = {
  VOICE_RECORDING: "izin perekaman suara",
  THIRD_PARTY_AI: "izin pemrosesan AI pihak ketiga (Groq)",
};

export interface HasilCekConsentLatihan {
  /** true bila kedua consent latihan aktif. */
  aktif: boolean;
  /** Tipe consent yang tidak ada / tidak aktif (kosong bila aktif). */
  belumAktif: ConsentType[];
}

/**
 * Memeriksa consent aktif pengguna dari database. Hanya membaca;
 * tidak mengubah consent, kuota, atau data lain.
 */
export async function cekConsentLatihan(
  userId: string
): Promise<HasilCekConsentLatihan> {
  const baris = await prisma.consent.findMany({
    where: { userId, consentType: { in: [...CONSENT_LATIHAN] } },
    select: {
      consentType: true,
      status: true,
      grantedAt: true,
      revokedAt: true,
    },
  });

  // Baris terbaru per tipe: waktu efektif adalah revokedAt bila baris itu
  // pencabutan, selain itu grantedAt. Ini menangani kedua pola pencabutan:
  // baris baru berstatus REVOKED maupun baris lama yang statusnya diubah.
  const terbaru = new Map<ConsentType, { status: string; waktu: number }>();
  for (const b of baris) {
    const waktu = (b.revokedAt ?? b.grantedAt).getTime();
    const sebelumnya = terbaru.get(b.consentType);
    if (!sebelumnya || waktu >= sebelumnya.waktu) {
      terbaru.set(b.consentType, { status: b.status, waktu });
    }
  }

  const belumAktif = CONSENT_LATIHAN.filter(
    (tipe) => terbaru.get(tipe)?.status !== "GRANTED"
  );
  return { aktif: belumAktif.length === 0, belumAktif };
}

/** Pesan penolakan 403 yang jelas untuk consent yang belum aktif. */
export function pesanConsentBelumAktif(belumAktif: ConsentType[]): string {
  const daftar = belumAktif
    .map((tipe) => LABEL_CONSENT[tipe] ?? tipe)
    .join(" dan ");
  return (
    `Latihan belum dapat diproses karena persetujuan ${daftar} belum aktif ` +
    `(belum diberikan atau sudah dicabut). Aktifkan kembali persetujuan ` +
    `tersebut di halaman Profil sebelum merekam atau mengirim hasil latihan. ` +
    `Audio/transkrip tidak dikirim ke Groq dan kuota Anda tidak terpotong.`
  );
}
