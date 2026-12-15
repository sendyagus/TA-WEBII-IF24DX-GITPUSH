import type {
  Lesson,
  PublicUser,
  Unit,
  UserProfileState,
} from "@/types";

/**
 * Memformat durasi detik menjadi string MM:SS.
 */
export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (totalSeconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

/**
 * Memilih MIME audio MediaRecorder yang didukung oleh browser.
 */
export function pickSupportedAudioMime(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "";
  }
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // Abaikan MIME yang tidak didukung browser
    }
  }
  return "";
}

/**
 * Mengonversi PublicUser dari API /api/student/data ke state profil UI.
 */
export function mapStudentDataToUserProfile(
  publicUser: PublicUser,
  fallback: UserProfileState
): UserProfileState {
  const latestQuota = publicUser.quotas?.[0];
  // Tanpa baris kuota periode berjalan, kuota masih penuh (5 sesi,
  // 3 feedback AI) — sama seperti batas baku di lib/quota.ts. Konstanta
  // tidak diimpor dari sana karena modul itu menarik Prisma ke bundle client.
  const sessionsMax = latestQuota?.sesiHarianMaks ?? 5;
  const sessionsLeft = Math.max(
    0,
    sessionsMax - (latestQuota?.sesiHarianPakai ?? 0)
  );
  const aiMax = latestQuota?.kuotaFeedbackDasar ?? 3;
  const aiLeft = Math.max(0, aiMax - (latestQuota?.kuotaFeedbackPakai ?? 0));

  // Consent aktif ditentukan baris TERBARU per tipe (waktu efektif:
  // revokedAt untuk pencabutan, selain itu grantedAt), sama seperti
  // gerbang consent di server (lib/consent.ts). Baris lama yang
  // GRANTED tidak menutupi pencabutan yang lebih baru.
  const consentTerbaru = new Map<string, { granted: boolean; waktu: number }>();
  for (const c of publicUser.consents ?? []) {
    const waktu = new Date(c.revokedAt ?? c.grantedAt).getTime();
    const sebelumnya = consentTerbaru.get(c.consentType);
    if (!sebelumnya || waktu >= sebelumnya.waktu) {
      consentTerbaru.set(c.consentType, {
        granted: c.status === "GRANTED",
        waktu,
      });
    }
  }
  const consentMap = new Map(
    [...consentTerbaru.entries()].map(([tipe, nilai]) => [tipe, nilai.granted])
  );

  return {
    nama: publicUser.nama || fallback.nama,
    status: publicUser.statusPengguna || fallback.status,
    goals: (publicUser.tujuanUtama ?? fallback.goals).slice(0, 2),
    birthYear: publicUser.tahunLahir || fallback.birthYear,
    isAdult: publicUser.isAdult ?? fallback.isAdult,
    xp: publicUser.stats?.totalXp ?? fallback.xp,
    streak: publicUser.stats?.currentStreak ?? fallback.streak,
    confidenceInitial:
      publicUser.confidenceLogs?.[0]?.nilai ?? fallback.confidenceInitial,
    confidenceCurrent:
      publicUser.confidenceLogs?.[publicUser.confidenceLogs.length - 1]?.nilai ??
      fallback.confidenceCurrent,
    sessionsLeft,
    sessionsMax,
    aiLeft,
    aiMax,
    consents: {
      terms: consentMap.get("TERMS_PRIVACY") ?? fallback.consents.terms,
      voice: consentMap.get("VOICE_RECORDING") ?? fallback.consents.voice,
      ai: consentMap.get("THIRD_PARTY_AI") ?? fallback.consents.ai,
    },
  };
}

/**
 * Menormalkan deskripsi unit dari API (kosong bila belum diisi admin).
 */
export function normalizeUnitsWithDefaults(apiUnits: Unit[]): Unit[] {
  return apiUnits.map((unit) => ({
    ...unit,
    deskripsi: unit.deskripsi ?? "",
  }));
}

/**
 * XP yang diberikan server saat lesson selesai: jumlah xpReward materi
 * PUBLISHED lesson itu (student/data hanya mengirim materi PUBLISHED),
 * dengan cadangan 10 XP bila tidak ada materi ber-XP. Cermin rumus di
 * app/api/student/lesson-complete agar teks UI sama dengan XP aslinya.
 */
export function xpRewardLesson(lesson: Lesson): number {
  const total = (lesson.materials ?? []).reduce(
    (jumlah, materi) => jumlah + materi.xpReward,
    0
  );
  return total > 0 ? total : 10;
}

/**
 * Mengekstrak daftar Lesson dari relasi Unit API ke format tampilan Roadmap.
 */
export function mapUnitsToLessons(apiUnits: Unit[]): Lesson[] {
  const result: Lesson[] = [];

  for (const unit of apiUnits) {
    for (const lesson of unit.lessons ?? []) {
      const progress = lesson.userProgress?.[0];
      const articleMat = lesson.materials?.find((m) => m.tipe === "ARTIKEL");

      result.push({
        ...lesson,
        completed: progress?.status === "completed",
        videoWatched: progress?.videoWatched ?? false,
        articleRead: progress?.articleRead ?? false,
        quizScore: progress?.scoreKuis ?? null,
        artikel: articleMat?.isiArtikel ?? "",
      });
    }
  }

  return result;
}
