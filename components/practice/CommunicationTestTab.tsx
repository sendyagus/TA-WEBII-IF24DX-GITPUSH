"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Mic, Sparkles } from "lucide-react";
import type {
  CalculatedResult,
  CaseStudy,
  SttStatus,
  TestStep,
  TranscriptSource,
  UserProfileState,
} from "@/types";
import { CaseSelectionStep } from "./CaseSelectionStep";
import { AudioRecordingStep } from "./AudioRecordingStep";
import { TranscriptReviewStep } from "./TranscriptReviewStep";
import { AnalysisResultStep } from "./AnalysisResultStep";

interface CommunicationTestTabProps {
  caseStudies: CaseStudy[];
  selectedCaseId: string;
  onSelectCase: (caseId: string) => void;
  testStep: TestStep;
  onChangeTestStep: (step: TestStep) => void;
  isRecording: boolean;
  micReady: boolean;
  recordDuration: number;
  reRecordLeft: number;
  transcript: string;
  onChangeTranscript: (value: string) => void;
  transcriptSource: TranscriptSource;
  /** Data siswa (termasuk consent) masih dimuat dari server. */
  isLoadingStudent: boolean;
  audioUrl: string | null;
  sttStatus: SttStatus;
  sttError: string | null;
  isSubmittingTest: boolean;
  submitError: string | null;
  calculatedResult: CalculatedResult | null;
  showAiFeedback: boolean;
  user: UserProfileState;
  waveBarsRef: RefObject<HTMLDivElement | null>;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onRetake: () => void;
  /** Opsional: kirim ulang rekaman terakhir ke STT tanpa merekam ulang. */
  onRetryTranscribe?: () => void;
  onSubmitAnalysis: () => void;
  onOpenAiFeedback: () => void;
  onFinishAndReset: () => void;
}

const STEP_LABELS: Array<{ step: TestStep; label: string }> = [
  { step: 1, label: "1. Kasus" },
  { step: 2, label: "2. Rekam Suara" },
  { step: 3, label: "3. Review Transkrip" },
  { step: 4, label: "4. Hasil & AI" },
];

export function CommunicationTestTab({
  caseStudies,
  selectedCaseId,
  onSelectCase,
  testStep,
  onChangeTestStep,
  isRecording,
  micReady,
  recordDuration,
  reRecordLeft,
  transcript,
  onChangeTranscript,
  transcriptSource,
  isLoadingStudent,
  audioUrl,
  sttStatus,
  sttError,
  isSubmittingTest,
  submitError,
  calculatedResult,
  showAiFeedback,
  user,
  waveBarsRef,
  onStartRecording,
  onStopRecording,
  onRetake,
  onRetryTranscribe,
  onSubmitAnalysis,
  onOpenAiFeedback,
  onFinishAndReset,
}: CommunicationTestTabProps) {
  const selectedCase =
    caseStudies.find((c) => c.id === selectedCaseId) || caseStudies[0];
  // Consent latihan aktif hanya bila izin perekaman suara DAN izin
  // pemrosesan AI pihak ketiga sama-sama aktif (sama seperti gerbang
  // server). Selama data masih dimuat, jangan tampilkan peringatan
  // palsu dari state awal yang kosong.
  const consentLatihanAktif = user.consents.voice && user.consents.ai;
  const tampilkanPeringatanConsent = !isLoadingStudent && !consentLatihanAktif;

  return (
    <div className="space-y-5">
      {/* Hero Banner Communication Test */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-6 text-white shadow-[0_14px_36px_rgba(79,70,229,0.28)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
              <CheckCircle2
                className="size-3.5 text-cyan-300"
                aria-hidden="true"
              />
              <span>Communication Test</span>
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Uji Kemampuan Komunikasi Anda!
            </h1>
            <p className="text-sm leading-relaxed text-indigo-100">
              Ikuti tes komunikasi untuk mengetahui level kemampuan Anda dan
              dapatkan rekomendasi belajar yang lebih tepat.
            </p>
          </div>

          <div className="hidden shrink-0 flex-col items-end gap-2.5 lg:flex">
            <div className="rounded-2xl border border-white/25 bg-white/15 px-4 py-3 text-right backdrop-blur-md">
              <p className="text-xs font-bold text-white">Tes sekarang,</p>
              <p className="text-xs font-medium text-indigo-100">
                ukur progres Anda!
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-50">
              <Mic className="size-3.5 text-cyan-300" aria-hidden="true" />
              <span>
                Sisa kuota: {user.sessionsLeft}/{user.sessionsMax}
              </span>
            </div>
          </div>
        </div>
      </section>

      {tampilkanPeringatanConsent && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:text-sm">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-bold">Persetujuan latihan belum aktif</p>
            <p>
              {!user.consents.voice && !user.consents.ai
                ? "Izin perekaman suara dan izin pemrosesan AI pihak ketiga (Groq) belum aktif, sehingga Anda belum dapat merekam atau mengirim hasil latihan."
                : !user.consents.voice
                  ? "Izin perekaman suara belum aktif, sehingga Anda belum dapat merekam atau mengirim hasil latihan."
                  : "Izin pemrosesan AI pihak ketiga (Groq) belum aktif, sehingga Anda belum dapat merekam atau mengirim hasil latihan."}
            </p>
            <p>
              Aktifkan kembali persetujuan tersebut di{" "}
              <Link href="/profil" className="font-bold underline">
                halaman Profil
              </Link>{" "}
              sebelum merekam.
            </p>
          </div>
        </div>
      )}

      {/* STEP INDICATOR */}
      <div className="grid grid-cols-2 gap-2 rounded-[20px] border border-slate-200/80 bg-white p-2 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:grid-cols-4">
        {STEP_LABELS.map((item) => {
          const isActive = testStep === item.step;
          const isDone = testStep > item.step;
          return (
            <div
              key={item.step}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-center text-xs font-bold transition ${
                isActive
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] text-white shadow-sm"
                  : isDone
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600"
              }`}
            >
              {isDone ? (
                <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
              ) : null}
              <span className="truncate">{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* STEP 1: PILIH KASUS STUDI */}
      {testStep === 1 && (
        <CaseSelectionStep
          caseStudies={caseStudies}
          selectedCaseId={selectedCaseId}
          onSelectCase={onSelectCase}
          onProceed={() => onChangeTestStep(2)}
        />
      )}

      {/* STEP 2: REKAM SUARA */}
      {testStep === 2 && selectedCase && (
        <AudioRecordingStep
          consentLatihanAktif={consentLatihanAktif}
          selectedCase={selectedCase}
          isRecording={isRecording}
          micReady={micReady}
          recordDuration={recordDuration}
          waveBarsRef={waveBarsRef}
          onStartRecording={onStartRecording}
          onStopRecording={onStopRecording}
          onChangeCase={() => onChangeTestStep(1)}
          onProceedToReview={() => onChangeTestStep(3)}
        />
      )}

      {/* STEP 3: REVIEW TRANSCRIPT */}
      {testStep === 3 && (
        <TranscriptReviewStep
          transcript={transcript}
          transcriptSource={transcriptSource}
          audioUrl={audioUrl}
          sttStatus={sttStatus}
          sttError={sttError}
          submitError={submitError}
          reRecordLeft={reRecordLeft}
          isSubmittingTest={isSubmittingTest}
          onChangeTranscript={onChangeTranscript}
          onRetake={onRetake}
          onRetryTranscribe={onRetryTranscribe}
          onSubmitAnalysis={onSubmitAnalysis}
        />
      )}

      {/* STEP 4: HASIL ANALISIS & RUMUS CI */}
      {testStep === 4 && calculatedResult && (
        <AnalysisResultStep
          result={calculatedResult}
          user={user}
          showAiFeedback={showAiFeedback}
          onOpenAiFeedback={onOpenAiFeedback}
          onFinish={onFinishAndReset}
        />
      )}
    </div>
  );
}
