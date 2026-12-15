import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { ambilAtauBuatKuotaHarian, periodeKuotaSekarang } from "@/lib/quota";
import { cekConsentLatihan, pesanConsentBelumAktif } from "@/lib/consent";
import {
  AiScoringUnavailableError,
  nilaiIsiDenganAi,
  type HasilPenilaianAi,
} from "@/lib/ai-scoring";
import type {
  AiFeedback,
  KeyPoint,
  SessionType,
  TestSubmitApiResponse,
  TestSubmitData,
  TestSubmitMetrics,
  TestSubmitRequest,
} from "@/types";
import { isRecord, normalizeKeyPoints } from "@/lib/api-normalizers";

const VALID_SESSION_TYPES: readonly SessionType[] = [
  "ASSESSMENT",
  "TEST",
  "RETEST",
  "DAILY",
];

function isValidSessionType(value: unknown): value is SessionType {
  return (
    typeof value === "string" &&
    VALID_SESSION_TYPES.includes(value as SessionType)
  );
}

function responsGagal(
  status: number,
  message: string
): NextResponse<TestSubmitApiResponse> {
  return NextResponse.json(
    { success: false, message, data: null },
    { status }
  );
}

/** Dilempar di dalam transaksi bila kuota berubah oleh permintaan lain. */
class KuotaBerubahError extends Error {
  constructor() {
    super("Kuota berubah oleh permintaan lain.");
    this.name = "KuotaBerubahError";
  }
}

interface MetrikLokal {
  durasiDetik: number;
  metrics: Omit<TestSubmitMetrics, "skorCakupan" | "skorStruktur">;
  /** Skor cakupan kata kunci keyPoints; null bila studi kasus tidak punya poin kunci. */
  skorCakupanKataKunci: number | null;
  /** Skor struktur heuristik lokal (pembuka, penghubung, penutup). */
  skorStrukturHeuristik: number;
}

/**
 * Metrik yang dihitung lokal dari transkrip: tempo (WPM), filler,
 * perkiraan jeda, cakupan kata kunci keyPoints, dan struktur heuristik.
 * Skor cakupan/struktur akhir ditentukan di POST (LLM bila kuota feedback
 * masih ada, heuristik lokal ini bila kuota feedback habis).
 */
function hitungMetrikLokal(
  transcript: string,
  duration: number,
  caseKeyPoints?: KeyPoint[]
): MetrikLokal {
  const durasiDetik = Math.max(20, Math.min(180, duration));
  const textLower = transcript.toLowerCase();
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const jumlahKata = words.length;

  // 1. Tempo (WPM)
  const wpm = Math.round((jumlahKata / durasiDetik) * 60);
  let skorTempo = 100;
  if (wpm < 120) {
    skorTempo = Math.max(40, Math.round(50 + (wpm / 120) * 50));
  } else if (wpm > 160) {
    skorTempo = Math.max(50, Math.round(100 - ((wpm - 160) / 40) * 40));
  }

  // 2. Filler words Bahasa Indonesia
  const fillerPatterns = [
    /\b(eee+|eee|eeh|eh+|ahh+|hmm+|anu|apa ya|apaan ya|gitu loh|kayak semacam)\b/gi,
  ];
  let jumlahFiller = 0;
  for (const pat of fillerPatterns) {
    const matches = transcript.match(pat);
    if (matches) jumlahFiller += matches.length;
  }
  const fillerPerMenit = Number(((jumlahFiller / durasiDetik) * 60).toFixed(1));
  let skorFiller = 100;
  if (fillerPerMenit > 1) {
    skorFiller = Math.max(35, Math.round(100 - (fillerPerMenit - 1) * 12));
  }

  // 3. Perkiraan jeda panjang dari tanda baca transkrip dan filler.
  //    (Transkrip web tidak membawa timestamp kata, jadi ini perkiraan
  //    lokal, bukan pengukuran jeda audio yang sebenarnya.)
  const ellipsesCount = (transcript.match(/\.\.\./g) || []).length;
  const jumlahJedaPanjang = Math.min(
    6,
    ellipsesCount + (jumlahFiller > 3 ? 2 : 0)
  );
  const totalDurasiJeda = Number((jumlahJedaPanjang * 1.8).toFixed(1));
  const rasioJeda = Number((totalDurasiJeda / durasiDetik).toFixed(3));
  const skorJeda = Math.min(
    100,
    Math.max(45, Math.round(100 - (jumlahJedaPanjang - 1) * 14))
  );

  // 4. Cakupan key points studi kasus (pencocokan kata kunci)
  let cakupanKeyPoints: KeyPoint[] = [];
  let skorCakupanKataKunci: number | null = null;

  if (caseKeyPoints && caseKeyPoints.length > 0) {
    let matchedCount = 0;
    cakupanKeyPoints = caseKeyPoints.map((kp) => {
      const triggers = kp.triggers ?? [];
      const isMatch = triggers.some((trigger) =>
        textLower.includes(trigger.toLowerCase())
      );
      if (isMatch) matchedCount++;
      return {
        label: kp.label,
        captured: isMatch,
      };
    });
    skorCakupanKataKunci = Math.round(
      (matchedCount / caseKeyPoints.length) * 100
    );
  }

  // 5. Struktur heuristik (pembuka, penghubung, penutup)
  const hasPembuka =
    /\b(halo|selamat|pagi|siang|sore|malam|terima kasih|menurut saya|jadi begini|perkenalkan)\b/i.test(
      transcript
    );
  const hasPenghubung =
    /\b(karena|tetapi|namun|selain itu|kemudian|sehingga|maka|oleh karena itu)\b/i.test(
      transcript
    );
  const hasPenutup =
    /\b(terima kasih|sekian|kesimpulannya|intinya|semoga|harapannya|mohon maaf)\b/i.test(
      transcript
    );

  let skorStrukturHeuristik = 60;
  if (hasPembuka) skorStrukturHeuristik += 15;
  if (hasPenghubung) skorStrukturHeuristik += 10;
  if (hasPenutup) skorStrukturHeuristik += 15;
  skorStrukturHeuristik = Math.min(100, skorStrukturHeuristik);

  return {
    durasiDetik,
    metrics: {
      wpm,
      durasiBicara: durasiDetik,
      jumlahKata,
      jumlahFiller,
      fillerPerMenit,
      jumlahJedaPanjang,
      totalDurasiJeda,
      rasioJeda,
      cakupanKeyPoints,
      skorJeda,
      skorFiller,
      skorTempo,
    },
    skorCakupanKataKunci,
    skorStrukturHeuristik,
  };
}

/**
 * Skor akhir berbobot sama seperti aplikasi Flutter:
 * kelancaran-jeda 30%, kebersihan ucapan 25%, cakupan isi 20%,
 * tempo 15%, struktur 10%.
 */
function hitungSkorAkhir(metrics: TestSubmitMetrics): {
  communicationIndex: number;
  kategori: string;
} {
  const communicationIndex = Number(
    (
      metrics.skorJeda * 0.3 +
      metrics.skorFiller * 0.25 +
      metrics.skorCakupan * 0.2 +
      metrics.skorTempo * 0.15 +
      metrics.skorStruktur * 0.1
    ).toFixed(1)
  );

  let kategori = "Perlu Latihan";
  if (communicationIndex >= 85) kategori = "Sangat Baik";
  else if (communicationIndex >= 70) kategori = "Baik";
  else if (communicationIndex >= 55) kategori = "Berkembang";

  return { communicationIndex, kategori };
}

function feedbackDariAi(penilaian: HasilPenilaianAi): AiFeedback {
  return {
    strengths: [
      ...penilaian.kekuatan,
      ...penilaian.contohKutipan.map(
        (kutipan) => `Contoh kutipan Anda: "${kutipan}"`
      ),
    ],
    weaknesses: penilaian.areaPerbaikan,
    recommendations: penilaian.saranKonkret,
  };
}

export async function POST(req: NextRequest) {
  // Wajib masuk: pengguna diambil dari sesi, bukan akun demo tetap.
  let user: Awaited<ReturnType<typeof getSessionUser>>;
  try {
    user = await getSessionUser();
  } catch (error) {
    console.error("Gagal memeriksa sesi pengguna:", error);
    return responsGagal(
      500,
      "Gagal memeriksa sesi Anda. Hasil belum tersimpan; coba lagi nanti."
    );
  }
  if (!user) {
    return responsGagal(
      401,
      "Anda harus masuk terlebih dahulu untuk mengirim hasil tes."
    );
  }
  const userId = user.id;

  // Gerbang consent: tanpa izin perekaman suara DAN izin pemrosesan AI
  // pihak ketiga yang aktif, transkrip tidak boleh dinilai AI (Groq)
  // maupun disimpan. Pemeriksaan ini sebelum kuota/Groq disentuh,
  // jadi penolakan tidak memotong kuota.
  let consent: Awaited<ReturnType<typeof cekConsentLatihan>>;
  try {
    consent = await cekConsentLatihan(userId);
  } catch (error) {
    console.error("Gagal memeriksa consent pengguna:", error);
    return responsGagal(
      500,
      "Gagal memeriksa persetujuan Anda. Hasil belum tersimpan dan kuota belum terpotong; coba lagi nanti."
    );
  }
  if (!consent.aktif) {
    return responsGagal(403, pesanConsentBelumAktif(consent.belumAktif));
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return responsGagal(400, "Body request harus berupa JSON yang valid.");
  }

  if (!isRecord(rawBody)) {
    return responsGagal(400, "Payload request harus berupa objek JSON.");
  }

  if (
    typeof rawBody.transcript !== "string" ||
    rawBody.transcript.trim().length === 0
  ) {
    return responsGagal(
      400,
      "Transkripsi wajib berupa string yang tidak kosong."
    );
  }

  if (
    rawBody.duration !== undefined &&
    (typeof rawBody.duration !== "number" ||
      !Number.isFinite(rawBody.duration) ||
      rawBody.duration < 0)
  ) {
    return responsGagal(400, "Durasi harus berupa angka valid >= 0.");
  }

  if (
    rawBody.caseId !== undefined &&
    rawBody.caseId !== null &&
    typeof rawBody.caseId !== "string"
  ) {
    return responsGagal(400, "caseId harus berupa string yang valid.");
  }

  if (
    rawBody.parentSessionId !== undefined &&
    rawBody.parentSessionId !== null &&
    typeof rawBody.parentSessionId !== "string"
  ) {
    return responsGagal(
      400,
      "parentSessionId harus berupa string yang valid."
    );
  }

  if (
    rawBody.sessionType !== undefined &&
    !isValidSessionType(rawBody.sessionType)
  ) {
    return responsGagal(
      400,
      "sessionType harus berupa salah satu dari: ASSESSMENT, TEST, RETEST, DAILY."
    );
  }

  const payload: TestSubmitRequest = {
    caseId:
      typeof rawBody.caseId === "string" && rawBody.caseId.trim().length > 0
        ? rawBody.caseId.trim()
        : undefined,
    sessionType: rawBody.sessionType ?? "TEST",
    parentSessionId:
      typeof rawBody.parentSessionId === "string" &&
      rawBody.parentSessionId.trim().length > 0
        ? rawBody.parentSessionId.trim()
        : undefined,
    transcript: rawBody.transcript.trim(),
    duration: rawBody.duration ?? 45,
  };

  try {
    // Studi kasus (bila dipilih) harus benar-benar ada.
    let caseStudy: {
      judul: string;
      promptBrief: string;
      keyPoints: KeyPoint[];
    } | null = null;
    if (payload.caseId) {
      const ditemukan = await prisma.caseStudy.findUnique({
        where: { id: payload.caseId },
        select: {
          judul: true,
          promptBrief: true,
          keyPoints: true,
          status: true,
        },
      });
      // Studi kasus yang belum diterbitkan diperlakukan seperti tidak ada;
      // pemeriksaan ini sebelum kuota disentuh, jadi kuota tidak terpotong.
      if (!ditemukan || ditemukan.status !== "PUBLISHED") {
        return responsGagal(
          404,
          "Studi kasus yang dipilih tidak ditemukan. Hasil belum tersimpan dan kuota belum terpotong."
        );
      }
      caseStudy = {
        judul: ditemukan.judul,
        promptBrief: ditemukan.promptBrief,
        keyPoints: normalizeKeyPoints(ditemukan.keyPoints),
      };
    }

    if (payload.parentSessionId) {
      const sesiInduk = await prisma.testSession.findFirst({
        where: { id: payload.parentSessionId, userId },
        select: { id: true },
      });
      if (!sesiInduk) {
        return responsGagal(
          400,
          "Sesi asal untuk retest tidak ditemukan. Hasil belum tersimpan dan kuota belum terpotong."
        );
      }
    }

    // Kuota sesi harian: habis berarti ditolak, tidak disimpan.
    const periode = periodeKuotaSekarang();
    const kuota = await ambilAtauBuatKuotaHarian(userId, periode);
    if (kuota.sesiHarianPakai >= kuota.sesiHarianMaks) {
      return responsGagal(
        429,
        `Kuota sesi latihan hari ini sudah habis (maks ${kuota.sesiHarianMaks} sesi per hari, reset pukul 01.00 WIB). Hasil belum tersimpan.`
      );
    }

    const lokal = hitungMetrikLokal(
      payload.transcript,
      payload.duration ?? 45,
      caseStudy?.keyPoints
    );

    // Penilaian AI hanya bila kuota feedback masih ada.
    const feedbackAiDiberikan =
      kuota.kuotaFeedbackPakai < kuota.kuotaFeedbackDasar;

    let skorCakupan: number;
    let skorStruktur: number;
    let aiFeedback: AiFeedback;
    let aiModelName: string | null = null;

    if (feedbackAiDiberikan) {
      let penilaian: HasilPenilaianAi;
      try {
        penilaian = await nilaiIsiDenganAi({
          transcript: payload.transcript,
          judulKasus: caseStudy?.judul,
          promptBrief: caseStudy?.promptBrief,
          keyPoints: lokal.metrics.cakupanKeyPoints,
        });
      } catch (error) {
        if (error instanceof AiScoringUnavailableError) {
          // Jujur: tanpa penilaian AI tidak ada skor karangan, sesi tidak
          // disimpan, dan kuota tidak dipotong. Pengguna dapat mencoba lagi.
          return responsGagal(
            503,
            `${error.message} Hasil belum tersimpan dan kuota belum terpotong; silakan coba lagi.`
          );
        }
        throw error;
      }

      // Cakupan isi: gabungan pencocokan kata kunci lokal dan skor isi LLM
      // (seperti aplikasi Flutter). Bila studi kasus tidak punya poin kunci,
      // skor isi LLM dipakai apa adanya.
      skorCakupan =
        lokal.skorCakupanKataKunci === null
          ? penilaian.skorIsi
          : Math.round(
              lokal.skorCakupanKataKunci * 0.5 + penilaian.skorIsi * 0.5
            );
      skorStruktur = penilaian.skorStruktur;
      aiFeedback = feedbackDariAi(penilaian);
      aiModelName = penilaian.model;
    } else {
      // Kuota feedback habis: skor murni metrik lokal + heuristik, dan
      // aiFeedback hanya berisi catatan jujur (bukan feedback karangan).
      skorCakupan = lokal.skorCakupanKataKunci ?? 0;
      skorStruktur = lokal.skorStrukturHeuristik;
      aiFeedback = {
        strengths: [],
        weaknesses: [
          `Kuota feedback AI hari ini sudah habis (maks ${kuota.kuotaFeedbackDasar} per hari, reset pukul 01.00 WIB). Skor ini dihitung dari metrik lokal dan pencocokan kata kunci studi kasus, tanpa penilaian AI. Feedback AI tersedia lagi setelah pukul 01.00 WIB.`,
        ],
        recommendations: [],
      };
    }

    const metrics: TestSubmitMetrics = {
      ...lokal.metrics,
      skorCakupan,
      skorStruktur,
    };
    const { communicationIndex, kategori } = hitungSkorAkhir(metrics);

    // Simpan sesi + metrik + hasil, potong kuota, dan catat akses feedback
    // dalam satu transaksi. Pemotongan kuota memakai update bersyarat agar
    // permintaan bersamaan tidak bisa melewati batas harian.
    const savedSession = await prisma.$transaction(async (tx) => {
      const potongKuota = await tx.userQuota.updateMany({
        where: {
          id: kuota.id,
          sesiHarianPakai: { lt: kuota.sesiHarianMaks },
          ...(feedbackAiDiberikan
            ? { kuotaFeedbackPakai: { lt: kuota.kuotaFeedbackDasar } }
            : {}),
        },
        data: {
          sesiHarianPakai: { increment: 1 },
          ...(feedbackAiDiberikan
            ? { kuotaFeedbackPakai: { increment: 1 } }
            : {}),
        },
      });
      if (potongKuota.count !== 1) {
        throw new KuotaBerubahError();
      }

      const sesi = await tx.testSession.create({
        data: {
          userId,
          caseId: payload.caseId ?? null,
          tipe: payload.sessionType ?? "TEST",
          parentSessionId: payload.parentSessionId ?? null,
          audioDuration: lokal.durasiDetik,
          audioExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          transcript: payload.transcript,
          status: "COMPLETED",
          metrics: {
            create: {
              durasiBicara: metrics.durasiBicara,
              jumlahKata: metrics.jumlahKata,
              wpm: metrics.wpm,
              jumlahFiller: metrics.jumlahFiller,
              fillerPerMenit: metrics.fillerPerMenit,
              jumlahJedaPanjang: metrics.jumlahJedaPanjang,
              totalDurasiJeda: metrics.totalDurasiJeda,
              rasioJeda: metrics.rasioJeda,
              cakupanKeyPoints: metrics.cakupanKeyPoints.map((kp) => ({
                label: kp.label,
                captured: Boolean(kp.captured),
              })),
              skorStruktur: metrics.skorStruktur,
            },
          },
          result: {
            create: {
              skorJeda: metrics.skorJeda,
              skorFiller: metrics.skorFiller,
              skorTempo: metrics.skorTempo,
              skorCakupan: metrics.skorCakupan,
              skorStruktur: metrics.skorStruktur,
              communicationIndex,
              kategori,
              aiFeedback: {
                strengths: aiFeedback.strengths,
                weaknesses: aiFeedback.weaknesses,
                recommendations: aiFeedback.recommendations,
              },
              aiModelName,
              aiPromptVersion: feedbackAiDiberikan ? "v1" : null,
            },
          },
        },
        include: {
          metrics: true,
          result: true,
        },
      });

      if (feedbackAiDiberikan && sesi.result) {
        await tx.feedbackAccess.create({
          data: {
            userId,
            resultId: sesi.result.id,
            status: "success",
            quotaCharged: true,
          },
        });
      }

      await tx.userStats.upsert({
        where: { userId },
        update: { totalXp: { increment: 25 } },
        create: { userId, totalXp: 25 },
      });

      return sesi;
    });

    const data: TestSubmitData = {
      sessionId: savedSession.id,
      resultId: savedSession.result ? savedSession.result.id : "",
      communicationIndex,
      kategori,
      metrics,
      aiFeedback,
    };

    const response: TestSubmitApiResponse = {
      success: true,
      message: feedbackAiDiberikan
        ? "Analisis tes komunikasi berhasil diproses."
        : "Analisis tes komunikasi berhasil diproses dengan metrik lokal (kuota feedback AI hari ini sudah habis).",
      data,
      meta: {
        persisted: true,
        feedbackAiDiberikan,
        periodeKuota: periode,
        sisaSesiHarian: Math.max(
          0,
          kuota.sesiHarianMaks - (kuota.sesiHarianPakai + 1)
        ),
        sisaKuotaFeedback: Math.max(
          0,
          kuota.kuotaFeedbackDasar -
            (kuota.kuotaFeedbackPakai + (feedbackAiDiberikan ? 1 : 0))
        ),
        path: req.nextUrl.pathname,
      },
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof KuotaBerubahError) {
      return responsGagal(
        429,
        "Kuota harian Anda baru saja berubah oleh permintaan lain. Hasil belum tersimpan; periksa sisa kuota lalu coba lagi."
      );
    }
    console.error("Test submit failed:", error);
    return responsGagal(
      500,
      "Gagal memproses atau menyimpan hasil tes komunikasi. Hasil belum tersimpan dan kuota belum terpotong; coba lagi nanti."
    );
  }
}
