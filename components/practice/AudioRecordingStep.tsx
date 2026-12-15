"use client";

import type { RefObject } from "react";
import { ArrowRight, Mic, Square } from "lucide-react";
import type { CaseStudy } from "@/types";
import { formatDuration } from "@/lib/communication-helpers";

interface AudioRecordingStepProps {
  /** false bila consent perekaman/AI belum aktif: rekam dinonaktifkan. */
  consentLatihanAktif: boolean;
  selectedCase: CaseStudy;
  isRecording: boolean;
  micReady: boolean;
  recordDuration: number;
  waveBarsRef: RefObject<HTMLDivElement | null>;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onChangeCase: () => void;
  onProceedToReview: () => void;
}

const WAVE_BAR_HEIGHTS = [
  40, 75, 55, 90, 60, 85, 45, 95, 70, 50, 80, 65, 90, 45,
];

export function AudioRecordingStep({
  consentLatihanAktif,
  selectedCase,
  isRecording,
  micReady,
  recordDuration,
  waveBarsRef,
  onStartRecording,
  onStopRecording,
  onChangeCase,
  onProceedToReview,
}: AudioRecordingStepProps) {
  return (
    <div className="card-tampil p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Langkah 2: Rekam Jawaban Lisan (Web Audio API)
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
          {selectedCase.judul}
        </h2>
        <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs sm:text-sm text-slate-800 leading-relaxed mt-3">
          <p className="font-semibold text-indigo-900 mb-1">Brief Situasi:</p>
          {selectedCase.promptBrief}
        </div>
      </div>

      {/* Key points to cover */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Poin Kunci yang Harus Dicakup:
        </span>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {selectedCase.keyPoints.map((kp, idx) => (
            <div key={idx} className="flex items-center gap-2 text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
              <span>{kp.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recording Deck */}
      <div className="p-8 rounded-3xl bg-slate-900 text-white flex flex-col items-center justify-center space-y-6 shadow-inner">
        {/* Timer Display */}
        <div className="text-center">
          <span className="font-mono text-4xl sm:text-5xl font-extrabold text-cyan-400">
            {formatDuration(recordDuration)}
          </span>
          <p className="text-xs text-slate-400 mt-1">
            {isRecording
              ? micReady
                ? "Sedang Merekam... Bicaralah secara tenang dan runtut."
                : "Menunggu izin mikrofon..."
              : "Siap merekam. Tekan tombol Mulai di bawah (butuh izin mikrofon)."}
          </p>
        </div>

        {/* Live Waveform (audio nyata via AnalyserNode) */}
        <div
          ref={waveBarsRef}
          className="flex items-center justify-center gap-1.5 h-14"
        >
          {WAVE_BAR_HEIGHTS.map((h, i) => (
            <div
              key={i}
              className={`w-1.5 rounded-full bg-cyan-400 transition-[height] duration-75 ${
                isRecording ? "wave-bar" : "opacity-30"
              }`}
              style={{
                height: `${isRecording ? h : 20}%`,
                animationDelay: `${i * 0.08}s`,
              }}
            ></div>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          {!isRecording ? (
            <button
              onClick={onStartRecording}
              disabled={!consentLatihanAktif}
              className="px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Mic className="w-5 h-5 text-cyan-300" />
              <span>Mulai Rekam Suara</span>
            </button>
          ) : (
            <button
              onClick={onStopRecording}
              className="px-6 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg flex items-center gap-2 transition"
            >
              <Square className="w-5 h-5 fill-white" />
              <span>Selesai Rekam ({recordDuration}s)</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onChangeCase}
          className="btn-outlined-tampil text-xs sm:text-sm"
        >
          Ganti Kasus
        </button>
        <button
          onClick={onProceedToReview}
          disabled={recordDuration < 5}
          className="btn-primary-tampil text-xs sm:text-sm"
        >
          <span>Lanjut Review Transkripsi</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
