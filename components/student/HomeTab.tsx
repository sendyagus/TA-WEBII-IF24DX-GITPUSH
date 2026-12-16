"use client";

import Link from "next/link";
import {
  Award,
  BookOpen,
  Clock,
  Mic,
  Sliders,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { CaseStudy, TestSession, UserProfileState } from "@/types";

interface HomeTabProps {
  user: UserProfileState;
  testSessions: TestSession[];
  challengeCase: CaseStudy | null;
  onStartChallenge: () => void;
}

export function HomeTab({
  user,
  testSessions,
  challengeCase,
  onStartChallenge,
}: HomeTabProps) {
  // Sesi asli terbaru yang sudah memiliki skor CI.
  const latestSession = [...testSessions]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .find((session) => session.result?.communicationIndex != null);
  const latestResult = latestSession?.result ?? null;

  // Fokus aspek: sub-skor terlemah pada sesi terakhir.
  const aspectScores = latestResult
    ? [
        { label: "Kelancaran & Jeda", score: latestResult.skorJeda },
        { label: "Kebersihan Ucapan", score: latestResult.skorFiller },
        { label: "Tempo", score: latestResult.skorTempo },
        { label: "Cakupan Isi", score: latestResult.skorCakupan },
        { label: "Struktur", score: latestResult.skorStruktur },
      ].filter(
        (aspect): aspect is { label: string; score: number } =>
          aspect.score != null && !Number.isNaN(aspect.score)
      )
    : [];
  const weakestAspect =
    aspectScores.length > 0
      ? aspectScores.reduce((weakest, aspect) =>
          aspect.score < weakest.score ? aspect : weakest
        )
      : null;

  const levelLabel =
    user.xp >= 800
      ? "Level Profesional"
      : user.xp >= 200
        ? "Level Menengah"
        : "Level Pemula";

  const firstName = user.nama.trim().split(" ")[0] || "Mahasiswa";
  const isQuotaExhausted = user.sessionsMax > 0 && user.sessionsLeft <= 0;
  const streakText =
    user.streak > 0
      ? `Streak ${user.streak} Hari Berturut-turut!`
      : "Mulai Streak Hari Ini — Latihan Perdana!";

  return (
    <div className="space-y-6">
      {/* Hero / Daily Motivation Banner */}
      <div className="card-tampil p-6 sm:p-8 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white relative overflow-hidden">
        <div className="relative z-10 space-y-4 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-cyan-300">
            <Zap className="w-3.5 h-3.5 fill-cyan-300 shrink-0" />
            <span>{streakText}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Selamat Datang Kembali, {firstName}!
          </h1>
          <p className="text-sm text-indigo-100 leading-relaxed">
            {isQuotaExhausted
              ? "Kuota 5 sesi latihan harianmu hari ini sudah terpakai semua. Pelajari materi di Roadmap Belajar sambil menunggu reset pukul 01:00 WIB."
              : "Hari ini target latihanmu adalah menjaga tempo 120–160 WPM dan eliminasi filler words. Selesaikan tantangan latihan untuk mengumpulkan XP."}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isQuotaExhausted ? (
              <>
                <Link
                  href="/materi"
                  className="px-5 py-2.5 rounded-2xl bg-white text-indigo-700 font-bold text-xs sm:text-sm hover:bg-indigo-50 shadow transition flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Pelajari Roadmap Materi</span>
                </Link>
                <span className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-indigo-100 font-semibold text-xs sm:text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-300" />
                  <span>Kuota Sesi Habis (0/{user.sessionsMax})</span>
                </span>
              </>
            ) : (
              <>
                <Link
                  href="/latihan"
                  className="px-5 py-2.5 rounded-2xl bg-white text-indigo-700 font-bold text-xs sm:text-sm hover:bg-indigo-50 shadow transition flex items-center gap-2"
                >
                  <Mic className="w-4 h-4" />
                  <span>Mulai Latihan Bicara</span>
                </Link>
                <Link
                  href="/materi"
                  className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Lanjut Roadmap</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Kartu Kuota Harian khusus tampilan Mobile/Tablet (di desktop tampil di sidebar) */}
      <div className="lg:hidden card-tampil p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Kuota Harian
          </span>
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Reset 01:00 WIB
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Sesi Latihan Rekam</span>
              <span className="text-indigo-600">
                Sisa {user.sessionsLeft} dari {user.sessionsMax}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{
                  width: `${
                    user.sessionsMax > 0
                      ? (user.sessionsLeft / user.sessionsMax) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Feedback Analisis AI</span>
              <span className="text-purple-600">
                Sisa {user.aiLeft} dari {user.aiMax}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-600 rounded-full transition-all"
                style={{
                  width: `${
                    user.aiMax > 0 ? (user.aiLeft / user.aiMax) * 100 : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grid Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="card-tampil p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-medium">
              Tingkat Kemampuan
            </p>
            <h3 className="text-lg font-bold text-slate-900 truncate">
              {levelLabel}
            </h3>
            <p className="text-[11px] text-indigo-600 font-semibold">
              {user.xp} Total XP
            </p>
          </div>
        </div>

        <div className="card-tampil p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center text-cyan-600 font-bold shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-medium">
              Skor CI Terakhir
            </p>
            <h3 className="text-lg font-bold text-slate-900">
              {latestResult
                ? `${latestResult.communicationIndex.toFixed(1)} / 100`
                : "—"}
            </h3>
            <p className="text-[11px] text-cyan-600 font-semibold">
              {latestResult
                ? `Kategori: ${latestResult.kategori}`
                : "Belum ada sesi — mulai latihan pertamamu"}
            </p>
          </div>
        </div>

        <div className="card-tampil p-5 flex items-center gap-4 sm:col-span-2 lg:col-span-1">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 font-bold shrink-0">
            <Sliders className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-medium">Fokus Aspek</p>
            <h3 className="text-lg font-bold text-slate-900 truncate">
              {weakestAspect ? weakestAspect.label : "—"}
            </h3>
            <p className="text-[11px] text-purple-600 font-semibold">
              {weakestAspect
                ? `Sub-skor terendah sesi terakhir: ${weakestAspect.score.toFixed(1)}`
                : "Tentukan setelah latihan pertamamu"}
            </p>
          </div>
        </div>
      </div>

      {/* Challenge Card: kasus published sebenarnya dari data */}
      <div className="card-tampil p-5 sm:p-6 space-y-4">
        {challengeCase ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Tantangan Latihan
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
                  {challengeCase.judul}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {challengeCase.promptBrief}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {challengeCase.kategori} • {challengeCase.difficulty} • durasi
                  maks {challengeCase.durasiMaks} detik
                </p>
              </div>
              <span className="inline-flex self-start px-3 py-1 bg-amber-100 text-amber-800 rounded-full font-bold text-xs shrink-0">
                +25 XP
              </span>
            </div>
            {isQuotaExhausted ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled
                  className="px-4 py-2.5 rounded-2xl bg-slate-200 text-slate-500 font-semibold text-xs sm:text-sm cursor-not-allowed inline-flex items-center gap-2"
                >
                  <Clock className="w-4 h-4" />
                  <span>Kuota Harian Habis — Reset 01:00 WIB</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartChallenge}
                className="btn-primary-tampil w-full sm:w-auto text-xs sm:text-sm"
              >
                <Mic className="w-4 h-4" />
                <span>Mulai Rekam Tantangan</span>
              </button>
            )}
          </>
        ) : (
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Tantangan Latihan
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
              Belum ada kasus latihan
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Belum ada kasus yang diterbitkan untuk tantangan latihan. Coba
              lagi nanti setelah kasus baru diterbitkan.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}