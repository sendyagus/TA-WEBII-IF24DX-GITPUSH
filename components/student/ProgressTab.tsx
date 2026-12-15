"use client";

import { CheckCircle2, History, Mic, TrendingDown } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="card-tampil p-6 sm:p-8 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Riwayat Latihan
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {isTestVsRetest
              ? "Perbandingan Test Awal vs Retest"
              : "Perbandingan Dua Sesi Terakhir"}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Mengevaluasi efektivitas latihan dari sesi aslimu: perubahan skor
            CI, tempo bicara, dan filler words.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <History className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-900">
              Belum ada sesi latihan
            </p>
            <p className="text-xs text-slate-600">
              Riwayat dan perbandingan skor akan muncul di sini setelah kamu
              menyelesaikan latihan pertamamu.
            </p>
            <button
              onClick={onStartNewCaseTest}
              className="btn-primary-tampil w-auto text-xs sm:text-sm mx-auto"
            >
              <Mic className="w-4 h-4" />
              <span>Mulai Latihan Pertama (+25 XP)</span>
            </button>
          </div>
        ) : (
          <>
            {hasComparison && comparisonNewer && comparisonOlder ? (
              <>
                <div className="grid grid-cols-2 gap-4">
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
                  className={`p-5 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
                    improved
                      ? "bg-emerald-50 border-emerald-200"
                      : "bg-amber-50 border-amber-200"
                  }`}
                >
                  <div className="space-y-1">
                    <h4
                      className={`font-bold text-sm flex items-center gap-1.5 ${
                        improved ? "text-emerald-900" : "text-amber-900"
                      }`}
                    >
                      {improved ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-amber-600" />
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
                    onClick={onStartNewCaseTest}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition"
                  >
                    Uji Kasus Baru (+25 XP)
                  </button>
                </div>
              </>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Perbandingan skor membutuhkan minimal dua sesi yang sudah
                  memiliki hasil. Selesaikan satu latihan lagi untuk melihat
                  perubahan skormu.
                </p>
                <button
                  onClick={onStartNewCaseTest}
                  className="btn-primary-tampil w-auto text-xs sm:text-sm"
                >
                  <Mic className="w-4 h-4" />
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
