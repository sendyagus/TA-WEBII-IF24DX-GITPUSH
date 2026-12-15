"use client";

import {
  AlertCircle,
  CheckCircle2,
  FileText,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { SttStatus, TranscriptSource } from "@/types";

interface TranscriptReviewStepProps {
  transcript: string;
  /** Asal transkrip, agar label tidak mengklaim ketikan manual sebagai hasil Whisper. */
  transcriptSource: TranscriptSource;
  audioUrl: string | null;
  sttStatus: SttStatus;
  sttError: string | null;
  submitError: string | null;
  reRecordLeft: number;
  isSubmittingTest: boolean;
  onChangeTranscript: (value: string) => void;
  onRetake: () => void;
  onSubmitAnalysis: () => void;
  /** Opsional: kirim ulang rekaman terakhir ke STT tanpa merekam ulang. */
  onRetryTranscribe?: () => void;
}

export function TranscriptReviewStep({
  transcript,
  transcriptSource,
  audioUrl,
  sttStatus,
  sttError,
  submitError,
  reRecordLeft,
  isSubmittingTest,
  onChangeTranscript,
  onRetake,
  onSubmitAnalysis,
  onRetryTranscribe,
}: TranscriptReviewStepProps) {
  // Label jujur sesuai asal teks: hanya hasil STT yang boleh disebut
  // hasil Groq Whisper; ketikan manual disebut ketikan manual.
  const labelSumber =
    transcriptSource === "whisper"
      ? "Transkripsi dari Groq Whisper (Read/Edit):"
      : transcriptSource === "whisper-edited"
        ? "Transkripsi Groq Whisper yang sudah Anda sunting (Read/Edit):"
        : transcriptSource === "manual"
          ? "Transkrip ketikan manual Anda (bukan hasil Whisper):"
          : "Transkrip (Read/Edit):";
  const judulLangkah =
    transcriptSource === "manual"
      ? "Periksa Transkrip Manual"
      : "Periksa Hasil Speech-to-Text";
  const deskripsiLangkah =
    transcriptSource === "whisper"
      ? "Transkripsi di bawah dihasilkan dari audio Anda via Groq Whisper STT. Anda dapat menyesuaikan teks sebelum rumus Communication Index dihitung."
      : transcriptSource === "whisper-edited"
        ? "Transkripsi awal dihasilkan dari audio Anda via Groq Whisper STT dan sudah Anda sunting; teks yang dianalisis adalah versi suntingan Anda."
        : transcriptSource === "manual"
          ? "Teks di bawah adalah ketikan manual Anda, bukan hasil Groq Whisper. Periksa kembali sebelum rumus Communication Index dihitung."
          : "Belum ada transkrip dari Groq Whisper. Selesaikan rekaman/STT, atau ketik transkrip secara manual di bawah sebelum rumus Communication Index dihitung.";
  return (
    <div className="card-tampil p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          {transcriptSource === "manual"
            ? "Langkah 3: Review Transkrip Manual"
            : "Langkah 3: Review Transkripsi STT (PRD Bagian 10.11)"}
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
          {judulLangkah}
        </h2>
        <p className="text-xs text-slate-600 mt-1">{deskripsiLangkah}</p>
      </div>

      {/* Status STT */}
      {sttStatus === "uploading" && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-800">
          <Sparkles className="w-5 h-5 animate-spin" />
          <span className="font-semibold">
            Mentranskripsi audio via Groq Whisper… Tunggu sebentar.
          </span>
        </div>
      )}
      {sttStatus === "error" && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Speech-to-Text belum berhasil</p>
            <p>{sttError}</p>
            <p className="text-amber-800">
              Transkrip tidak dibuat secara otomatis. Anda dapat mencoba
              transkripsi lagi, merekam ulang, atau mengetik transkrip
              secara manual di bawah, lalu lanjut analisis.
            </p>
            {onRetryTranscribe && (
              <button
                onClick={onRetryTranscribe}
                className="btn-outlined-tampil text-xs flex items-center gap-1.5 mt-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Coba Transkripsi Lagi</span>
              </button>
            )}
          </div>
        </div>
      )}
      {sttStatus === "done" && (
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-4 h-4" />
          <span>
            Transkrip dari audio berhasil dibuat. Silakan tinjau &amp; perbaiki
            bila perlu.
          </span>
        </div>
      )}

      {submitError && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-900">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <div className="space-y-0.5">
            <p className="font-bold">Gagal memproses analisis</p>
            <p>{submitError}</p>
            <p className="text-rose-800">
              Tidak ada hasil yang ditampilkan untuk percobaan ini. Periksa
              transkrip Anda, lalu tekan tombol &quot;Proses Analisis &amp;
              Rumus CI&quot; di bawah untuk mencoba lagi.
            </p>
          </div>
        </div>
      )}

      {/* Pemutaran audio hasil rekam */}
      {audioUrl && (
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700">
            Audio Ter rekam:
          </span>
          <audio controls src={audioUrl} className="w-full h-10 rounded-xl" />
        </div>
      )}

      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-indigo-600" />
          <span>{labelSumber}</span>
        </label>
        <textarea
          rows={4}
          value={transcript}
          onChange={(e) => onChangeTranscript(e.target.value)}
          disabled={sttStatus === "uploading"}
          placeholder={
            sttStatus === "uploading"
              ? "Menunggu hasil transkripsi dari Groq Whisper…"
              : "Tidak ada transkrip. Rekam ulang atau ketik hasil ucapan Anda di sini."
          }
          className="w-full p-4 rounded-2xl bg-white border border-indigo-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 leading-relaxed shadow-inner disabled:opacity-60"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          onClick={onRetake}
          disabled={reRecordLeft <= 0}
          className="btn-outlined-tampil text-xs sm:text-sm flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Rekam Ulang (Sisa {reRecordLeft}x)</span>
        </button>

        <button
          onClick={onSubmitAnalysis}
          disabled={isSubmittingTest || sttStatus === "uploading"}
          className="btn-primary-tampil text-xs sm:text-sm"
        >
          {isSubmittingTest ? (
            <span>Menghitung Rumus CI...</span>
          ) : (
            <>
              <span>Proses Analisis &amp; Rumus CI</span>
              <Sparkles className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
