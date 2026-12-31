import type {
  ConsentDetailState,
  ConsentTypeKey,
  Lesson,
  PublicUser,
  SelfConfidenceEntry,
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

  const toIsoString = (value: Date | string | null | undefined): string | null => {
    if (!value) return null;
    if (typeof value === "string") return value;
    return value.toISOString();
  };

  // Consent aktif ditentukan baris TERBARU per tipe (waktu efektif:
  // revokedAt untuk pencabutan, selain itu grantedAt), sama seperti
  // gerbang consent di server (lib/consent.ts). Baris lama yang
  // GRANTED tidak menutupi pencabutan yang lebih baru.
  const consentTerbaru = new Map<
    string,
    {
      granted: boolean;
      docVersion: string;
      grantedAt: string | null;
      revokedAt: string | null;
      updatedAt: string | null;
      waktu: number;
    }
  >();
  for (const c of publicUser.consents ?? []) {
    const isGranted = c.status === "GRANTED";
    const waktuEfektif = isGranted
      ? c.grantedAt
      : (c.revokedAt ?? c.grantedAt);
    const waktu = new Date(waktuEfektif).getTime();
    const sebelumnya = consentTerbaru.get(c.consentType);
    if (!sebelumnya || waktu >= sebelumnya.waktu) {
      consentTerbaru.set(c.consentType, {
        granted: isGranted,
        docVersion: c.docVersion || "v1.4",
        grantedAt: isGranted ? toIsoString(c.grantedAt) : null,
        revokedAt: isGranted ? null : toIsoString(waktuEfektif),
        updatedAt: toIsoString(waktuEfektif),
        waktu,
      });
    }
  }

  const fallbackDetail = (
    key: ConsentTypeKey,
    granted: boolean
  ): ConsentDetailState => {
    const found = consentTerbaru.get(key);
    if (found) {
      return {
        granted: found.granted,
        docVersion: found.docVersion,
        grantedAt: found.grantedAt,
        revokedAt: found.revokedAt,
        updatedAt: found.updatedAt,
      };
    }
    return fallback.consentDetails?.[key] ?? {
      granted,
      docVersion: "v1.4",
      grantedAt: null,
      revokedAt: null,
      updatedAt: null,
    };
  };

  const termsGranted =
    consentTerbaru.get("TERMS_PRIVACY")?.granted ?? fallback.consents.terms;
  const voiceGranted =
    consentTerbaru.get("VOICE_RECORDING")?.granted ?? fallback.consents.voice;
  const aiGranted =
    consentTerbaru.get("THIRD_PARTY_AI")?.granted ?? fallback.consents.ai;

  const confidenceLogs: SelfConfidenceEntry[] = (
    publicUser.confidenceLogs ?? []
  ).map((log) => ({
    id: log.id,
    nilai: log.nilai,
    konteks: log.konteks,
    tanggal: toIsoString(log.tanggal) ?? "",
  }));

  return {
    nama: publicUser.nama || fallback.nama,
    email: publicUser.email || fallback.email || "",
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
    confidenceLogs,
    sessionsLeft,
    sessionsMax,
    aiLeft,
    aiMax,
    consents: {
      terms: termsGranted,
      voice: voiceGranted,
      ai: aiGranted,
    },
    consentDetails: {
      TERMS_PRIVACY: fallbackDetail("TERMS_PRIVACY", termsGranted),
      VOICE_RECORDING: fallbackDetail("VOICE_RECORDING", voiceGranted),
      THIRD_PARTY_AI: fallbackDetail("THIRD_PARTY_AI", aiGranted),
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
