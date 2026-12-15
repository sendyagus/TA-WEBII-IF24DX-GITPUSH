import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { cekConsentLatihan, pesanConsentBelumAktif } from "@/lib/consent";
import { prisma } from "@/lib/prisma";
import { periodeKuotaSekarang } from "@/lib/quota";

// ============================================================================
// Speech-to-Text endpoint (PRD Bagian 10.11) — Groq Whisper STT
// Menerima blob audio dari client (MediaRecorder), meneruskannya ke Groq
// Audio Transcriptions API, lalu mengembalikan teks transkrip (id-ID).
// Wajib masuk; kunci Groq hanya ada di server.
// ============================================================================

const GROQ_STT_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

/** Batas ukuran audio yang diteruskan ke Groq: 25 MB. */
const UKURAN_AUDIO_MAKS_BYTES = 25 * 1024 * 1024;

/**
 * MIME audio yang diterima Groq Whisper, dipetakan ke ekstensi berkas
 * yang dikirim ke Groq. Di luar daftar ini permintaan ditolak (415)
 * sebelum Groq disentuh.
 */
const MIME_AUDIO_DIIZINKAN: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "mp4",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mpeg": "mpeg",
  "audio/mp3": "mp3",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
};

export async function POST(req: NextRequest) {
  try {
    let user: Awaited<ReturnType<typeof getSessionUser>>;
    try {
      user = await getSessionUser();
    } catch (error) {
      console.error("Gagal memeriksa sesi pengguna:", error);
      return NextResponse.json(
        {
          success: false,
          code: "SERVER_ERROR",
          message: "Gagal memeriksa sesi Anda. Coba lagi nanti.",
        },
        { status: 500 }
      );
    }
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          code: "UNAUTHORIZED",
          message:
            "Anda harus masuk terlebih dahulu untuk menggunakan Speech-to-Text.",
        },
        { status: 401 }
      );
    }

    // Gerbang consent: tanpa izin perekaman suara DAN izin pemrosesan AI
    // pihak ketiga yang aktif, audio tidak boleh dikirim ke Groq.
    // Pemeriksaan ini sebelum kuota/Groq disentuh.
    const consent = await cekConsentLatihan(user.id);
    if (!consent.aktif) {
      return NextResponse.json(
        {
          success: false,
          code: "CONSENT_REQUIRED",
          message: pesanConsentBelumAktif(consent.belumAktif),
        },
        { status: 403 }
      );
    }

    // Kuota sesi periode berjalan harus masih tersisa agar STT tidak
    // menjadi jalur biaya Groq tanpa batas. Hanya dicek, tidak dipotong
    // di sini; pemotongan tetap terjadi saat submit hasil latihan.
    // Belum ada baris kuota periode ini berarti kuota masih penuh.
    const kuota = await prisma.userQuota.findUnique({
      where: {
        userId_periode: { userId: user.id, periode: periodeKuotaSekarang() },
      },
      select: { sesiHarianMaks: true, sesiHarianPakai: true },
    });
    if (kuota && kuota.sesiHarianPakai >= kuota.sesiHarianMaks) {
      return NextResponse.json(
        {
          success: false,
          code: "QUOTA_EXHAUSTED",
          message: `Kuota sesi latihan hari ini sudah habis (maks ${kuota.sesiHarianMaks} sesi per hari, reset pukul 01.00 WIB). Speech-to-Text tersedia lagi setelah pukul 01.00 WIB.`,
        },
        { status: 429 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY?.trim();

    if (!apiKey || apiKey === "gsk_demo_dummy_key") {
      return NextResponse.json(
        {
          success: false,
          code: "MISSING_API_KEY",
          message:
            "Speech-to-Text belum tersedia karena GROQ_API_KEY belum diisi di server. Anda tetap dapat mengetik transkrip secara manual.",
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const audio = formData.get("audio");
    // Bahasa dipaksa Bahasa Indonesia; nilai dari klien diabaikan agar
    // tidak bisa dipakai mengubah perilaku/biaya transkripsi.
    const language = "id";

    if (!audio || !(audio instanceof Blob)) {
      return NextResponse.json(
        { success: false, message: "Berkas audio tidak ditemukan dalam permintaan." },
        { status: 400 }
      );
    }

    if (audio.size === 0) {
      return NextResponse.json(
        { success: false, message: "Berkas audio kosong. Rekam ulang lalu coba lagi." },
        { status: 400 }
      );
    }

    if (audio.size > UKURAN_AUDIO_MAKS_BYTES) {
      return NextResponse.json(
        {
          success: false,
          code: "AUDIO_TOO_LARGE",
          message:
            "Ukuran audio melebihi batas 25 MB sehingga tidak dikirim ke Speech-to-Text. Rekam jawaban yang lebih singkat lalu coba lagi.",
        },
        { status: 413 }
      );
    }

    // Whitelist tipe audio; parameter MIME (mis. ";codecs=opus") diabaikan.
    const mime = (audio.type || "").split(";")[0].trim().toLowerCase();
    const ext = MIME_AUDIO_DIIZINKAN[mime];
    if (!ext) {
      return NextResponse.json(
        {
          success: false,
          code: "UNSUPPORTED_AUDIO_TYPE",
          message:
            "Format audio tidak didukung. Gunakan rekaman berformat webm, ogg, mp4, m4a, wav, mpeg, mp3, atau flac.",
        },
        { status: 415 }
      );
    }

    // Teruskan audio ke Groq (multipart/form-data)
    const groqForm = new FormData();
    groqForm.append("file", audio, `recording.${ext}`);
    groqForm.append("model", process.env.GROQ_STT_MODEL?.trim() || "whisper-large-v3");
    groqForm.append("language", language);
    groqForm.append("response_format", "json");
    groqForm.append("temperature", "0");

    let groqRes: Response;
    try {
      groqRes = await fetch(GROQ_STT_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: groqForm,
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      const timeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      console.warn("Groq STT tidak terjangkau:", error);
      return NextResponse.json(
        {
          success: false,
          code: "GROQ_UNREACHABLE",
          message: timeout
            ? "Speech-to-Text kehabisan waktu (lebih dari 60 detik). Coba lagi atau ketik transkrip secara manual."
            : "Speech-to-Text tidak dapat dihubungi. Coba lagi atau ketik transkrip secara manual.",
        },
        { status: 502 }
      );
    }

    if (!groqRes.ok) {
      const errText = await groqRes.text().catch(() => "");
      console.warn("Groq STT error:", groqRes.status, errText);
      return NextResponse.json(
        {
          success: false,
          code: "GROQ_ERROR",
          message: `Groq Whisper gagal memproses audio (HTTP ${groqRes.status}). Periksa kunci & kuota API.`,
        },
        { status: 502 }
      );
    }

    const groqJson = (await groqRes.json()) as { text?: string };
    const transcript = (groqJson.text || "").trim();

    if (transcript.length === 0) {
      return NextResponse.json(
        {
          success: false,
          code: "EMPTY_TRANSCRIPT",
          message: "Audio berhasil diproses tetapi tidak ada ucapan yang terdeteksi. Coba rekam lagi sambil berbicara lebih jelas.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ success: true, transcript, language });
  } catch (error: unknown) {
    console.error("STT route failed:", error);
    return NextResponse.json(
      {
        success: false,
        code: "SERVER_ERROR",
        message: "Gagal memproses Speech-to-Text. Coba lagi nanti.",
      },
      { status: 500 }
    );
  }
}
