"use client";

import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  History,
  Mic,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { TestSession } from "@/types";

interface ProgressTabProps {
  testSessions: TestSession[];
  onStartNewCaseTest: () => void;
}

function formatTanggal(value: Date | string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatAngka(value: number | null | undefined): string {
  return value == null || Number.isNaN(value) ? "—" : value.toFixed(1);
}

function labelTipe(tipe: TestSession["tipe"]): string {
  switch (tipe) {
    case "TEST":
      return "Test";
    case "RETEST":
      return "Retest";
    case "ASSESSMENT":
      return "Asesmen";
    case "DAILY":
      return "Latihan Harian";
    default:
      return tipe;
  }
}

function labelTempo(wpm: number): string {
  if (wpm < 120) return "Lambat";
  if (wpm > 160) return "Cepat";
  return "Optimal";
}

function SessionComparisonCard({
  session,
  heading,
  highlighted,
}: {
  session: TestSession;
  heading: string;
  highlighted?: boolean;
}) {
  const metrics = session.metrics;
  return (
    <div
      className={
        highlighted
          ? "p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-4 shadow-sm"
          : "p-5 rounded-2xl bg-white border border-slate-200 space-y-4"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs font-bold uppercase tracking-wider ${
            highlighted ? "text-indigo-600" : "text-slate-500"
          }`}
        >
          {heading}
        </span>
        <span className="text-xs font-semibold text-slate-400">
          {formatTanggal(session.createdAt)}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div
          className={
            highlighted
              ? "w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-2xl shadow"
              : "w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center font-extrabold text-2xl text-slate-800"
          }
        >
          {formatAngka(session.result?.communicationIndex)}
        </div>
        <div>
          <h4
            className={`font-bold text-sm ${
              highlighted ? "text-indigo-900" : "text-slate-900"
            }`}
          >
            Kategori: {session.result?.kategori ?? "—"}
          </h4>
          <p
            className={`text-xs ${
              highlighted ? "text-indigo-700" : "text-slate-500"
            }`}
          >
            Kasus: {session.caseStudy?.judul ?? "Kasus tidak tersedia"}
          </p>
        </div>
      </div>
      <div
        className={`space-y-1.5 text-xs pt-2 border-t ${
          highlighted
            ? "text-slate-700 border-indigo-200/60"
            : "text-slate-600 border-slate-100"
        }`}
      >
        <div className="flex justify-between">
          <span>Tempo Bicara:</span>
          <strong>
            {metrics
              ? `${formatAngka(metrics.wpm)} WPM (${labelTempo(metrics.wpm)})`
              : "—"}
          </strong>
        </div>
        <div className="flex justify-between">
          <span>Filler Words:</span>
          <strong>
            {metrics
              ? `${metrics.jumlahFiller} kata (${formatAngka(metrics.fillerPerMenit)}/min)`
              : "—"}
          </strong>
        </div>
        <div className="flex justify-between">
          <span>Jeda Panjang (&gt;1.5s):</span>
          <strong>{metrics ? `${metrics.jumlahJedaPanjang} kali` : "—"}</strong>
        </div>
      </div>
    </div>
  );
}

export function ProgressTab({
  testSessions,
  onStartNewCaseTest,
}: ProgressTabProps) {
  // Sesi asli dari /api/student/data, terbaru lebih dulu.
  const sessions = [...testSessions].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const scoredSessions = sessions.filter(
    (session) => session.result?.communicationIndex != null
  );

  // Perbandingan: RETEST terakhir melawan TEST terakhir sebelumnya bila ada,
  // selain itu dua sesi terakhir yang memiliki skor.
  const latestRetest = scoredSessions.find(
    (session) => session.tipe === "RETEST"
  );
  const testBeforeRetest = latestRetest
    ? scoredSessions.find(
        (session) =>
          session.tipe === "TEST" &&
          new Date(session.createdAt).getTime() <
            new Date(latestRetest.createdAt).getTime()
      )
    : undefined;
  const isTestVsRetest = Boolean(latestRetest && testBeforeRetest);
  const comparisonNewer = isTestVsRetest ? latestRetest : scoredSessions[0];
  const comparisonOlder = isTestVsRetest
    ? testBeforeRetest
    : scoredSessions[1];
  const hasComparison = Boolean(comparisonNewer && comparisonOlder);

  const deltaCi =
    hasComparison && comparisonNewer && comparisonOlder
      ? (comparisonNewer.result?.communicationIndex ?? 0) -
        (comparisonOlder.result?.communicationIndex ?? 0)
      : null;
  const deltaWpm =
    hasComparison && comparisonNewer?.metrics && comparisonOlder?.metrics
      ? comparisonNewer.metrics.wpm - comparisonOlder.metrics.wpm
      : null;
  const deltaFiller =
    hasComparison && comparisonNewer?.metrics && comparisonOlder?.metrics
      ? comparisonNewer.metrics.jumlahFiller -
        comparisonOlder.metrics.jumlahFiller
      : null;
  const improved = deltaCi != null && deltaCi > 0;

  const avgScore =
    scoredSessions.length > 0
      ? scoredSessions.reduce(
          (sum, s) => sum + (s.result?.communicationIndex ?? 0),
          0
        ) / scoredSessions.length
      : null;
  const totalRetests = sessions.filter((s) => s.tipe === "RETEST").length;
  const latestDate = sessions[0]?.createdAt ?? null;

  return (
    <div className="space-y-5">
      {/* Hero Banner Retest & Progress */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-6 text-white shadow-[0_14px_36px_rgba(79,70,229,0.28)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
              <TrendingUp className="size-3.5 text-cyan-300" aria-hidden="true" />
              <span>Retest &amp; Progress</span>
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Pantau Progress Belajar Anda!
            </h1>
            <p className="text-sm leading-relaxed text-indigo-100">
              Lakukan retest untuk melihat peningkatan kemampuan komunikasi Anda
              dari waktu ke waktu.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onStartNewCaseTest}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#4F46E5] shadow-md transition hover:bg-indigo-50 sm:text-sm"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>Lakukan Retest Sekarang</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="hidden shrink-0 rounded-2xl border border-white/25 bg-white/15 px-4 py-3 text-right backdrop-blur-md lg:block">
            <p className="text-xs font-bold text-white">Terus belajar,</p>
            <p className="text-xs font-medium text-indigo-100">
              capai versi terbaik diri Anda!
            </p>
          </div>
        </div>
      </section>

      {/* Ringkasan KPI Dinamis */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-3.5 rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full border-4 border-[#4F46E5] bg-indigo-50 text-xs font-extrabold text-[#4F46E5] tabular-nums">
            {avgScore != null ? avgScore.toFixed(0) : "—"}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Rata-rata Skor</p>
            <p className="text-base font-extrabold text-[#0F172A]">
              {avgScore != null ? `${avgScore.toFixed(1)} / 100` : "—"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-[#06B6D4]">
            <Mic className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Total Sesi</p>
            <p className="text-base font-extrabold text-[#0F172A]">
              {sessions.length} Kali
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-[#8B5CF6]">
            <RefreshCw className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Total Retest</p>
            <p className="text-base font-extrabold text-[#0F172A]">
              {totalRetests} Kali
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
            <Calendar className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Terakhir Latihan
            </p>
            <p className="truncate text-sm font-extrabold text-[#0F172A]">
              {latestDate ? formatTanggal(latestDate) : "Belum ada"}
            </p>
          </div>
        </div>
      </div>

      {/* Perbandingan & Riwayat */}
      <div className="space-y-6 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:p-7">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
            Riwayat Latihan
          </span>
          <h2 className="mt-1 text-xl font-extrabold text-[#0F172A] sm:text-2xl">
            {isTestVsRetest
              ? "Perbandingan Test Awal vs Retest"
              : "Perbandingan Dua Sesi Terakhir"}
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Mengevaluasi efektivitas latihan dari sesi asli Anda: perubahan
            skor CI, tempo bicara, dan filler words.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
            <History className="mx-auto size-8 text-slate-400" />
            <p className="text-sm font-bold text-[#0F172A]">
              Belum ada sesi latihan
            </p>
            <p className="text-xs text-slate-600">
              Riwayat dan perbandingan skor akan muncul di sini setelah Anda
              menyelesaikan latihan pertama Anda.
            </p>
            <button
              type="button"
              onClick={onStartNewCaseTest}
              className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 sm:text-sm"
            >
              <Mic className="size-4" />
              <span>Mulai Latihan Pertama (+25 XP)</span>
            </button>
          </div>
        ) : (
          <>
            {hasComparison && comparisonNewer && comparisonOlder ? (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <SessionComparisonCard
                    session={comparisonOlder}
                    heading={
                      isTestVsRetest
                        ? "Test Awal"
                        : `Sesi Sebelumnya • ${labelTipe(comparisonOlder.tipe)}`
                    }
                  />
                  <SessionComparisonCard
                    session={comparisonNewer}
                    heading={
                      isTestVsRetest
                        ? "Retest"
                        : `Sesi Terakhir • ${labelTipe(comparisonNewer.tipe)}`
                    }
                    highlighted
                  />
                </div>

                <div
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
                    improved
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-amber-200 bg-amber-50"
                  }`}
                >
                  <div className="space-y-1">
                    <h4
                      className={`flex items-center gap-1.5 text-sm font-bold ${
                        improved ? "text-emerald-900" : "text-amber-900"
                      }`}
                    >
                      {improved ? (
                        <CheckCircle2 className="size-4 text-emerald-600" />
                      ) : (
                        <TrendingDown className="size-4 text-amber-600" />
                      )}
                      <span>
                        {deltaCi != null && deltaCi > 0
                          ? `Peningkatan +${formatAngka(deltaCi)} Poin CI`
                          : deltaCi != null && deltaCi < 0
                            ? `Perubahan ${formatAngka(deltaCi)} Poin CI`
                            : "Skor CI belum berubah"}
                      </span>
                    </h4>
                    <p
                      className={`text-xs leading-relaxed ${
                        improved ? "text-emerald-800" : "text-amber-800"
                      }`}
                    >
                      Tempo bicara berubah{" "}
                      {deltaWpm == null
                        ? "—"
                        : `${deltaWpm > 0 ? "+" : ""}${formatAngka(deltaWpm)} WPM`}
                      , filler words berubah{" "}
                      {deltaFiller == null
                        ? "—"
                        : `${deltaFiller > 0 ? "+" : ""}${deltaFiller} kata`}{" "}
                      dibanding sesi pembanding.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartNewCaseTest}
                    className="min-h-10 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    Uji Kasus Baru (+25 XP)
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs leading-relaxed text-slate-600">
                  Perbandingan skor membutuhkan minimal dua sesi yang sudah
                  memiliki hasil. Selesaikan satu latihan lagi untuk melihat
                  perubahan skor Anda.
                </p>
                <button
                  type="button"
                  onClick={onStartNewCaseTest}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 sm:text-sm"
                >
                  <Mic className="size-4" />
                  <span>Latihan Lagi (+25 XP)</span>
                </button>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Semua Sesi ({sessions.length})
                {sessions.length > 10 ? " — menampilkan 10 terbaru" : ""}
              </h3>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {sessions.slice(0, 10).map((session) => (
                  <div
                    key={session.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900">
                        {session.caseStudy?.judul ?? "Kasus tidak tersedia"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatTanggal(session.createdAt)} •{" "}
                        {labelTipe(session.tipe)}
                        {session.status !== "COMPLETED"
                          ? ` • ${session.status}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        Skor CI:{" "}
                        <strong className="text-slate-900">
                          {formatAngka(session.result?.communicationIndex)}
                        </strong>
                      </span>
                      <span>
                        Tempo:{" "}
                        <strong className="text-slate-900">
                          {session.metrics
                            ? `${formatAngka(session.metrics.wpm)} WPM`
                            : "—"}
                        </strong>
                      </span>
                      <span>
                        Filler:{" "}
                        <strong className="text-slate-900">
                          {session.metrics
                            ? `${session.metrics.jumlahFiller} kata (${formatAngka(session.metrics.fillerPerMenit)}/min)`
                            : "—"}
                        </strong>
                      </span>
                      {session.metrics ? (
                        <span>
                          Jeda panjang:{" "}
                          <strong className="text-slate-900">
                            {session.metrics.jumlahJedaPanjang} kali
                          </strong>
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
