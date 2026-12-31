"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Mic,
  Play,
  Sliders,
  Sparkles,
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

function formatWaktuSingkatWib(iso: string | Date): string {
  const date = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(date) + " WIB"
  );
}

export function HomeTab({
  user,
  testSessions,
  challengeCase,
  onStartChallenge,
}: HomeTabProps) {
  const sortedSessions = [...testSessions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Sesi asli terbaru yang sudah memiliki skor CI.
  const latestSession = sortedSessions.find(
    (session) => session.result?.communicationIndex != null
  );
  const latestResult = latestSession?.result ?? null;
  const recentSessions = sortedSessions.slice(0, 3);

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
    <div className="space-y-5">
      {/* Hero / Daily Motivation Banner */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-6 text-white shadow-[0_14px_36px_rgba(79,70,229,0.28)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-24 size-56 rounded-full bg-[#06B6D4]/25 blur-3xl"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
              <Zap className="size-3.5 fill-cyan-300 text-cyan-300 shrink-0" />
              <span>{streakText}</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Selamat Datang Kembali, {firstName}!
            </h1>
            <p className="text-sm leading-relaxed text-indigo-100">
              {isQuotaExhausted
                ? `Kuota ${user.sessionsMax} sesi latihan harian Anda hari ini sudah terpakai semua. Pelajari materi di Roadmap Belajar sambil menunggu reset pukul 01:00 WIB.`
                : "Hari ini, saat yang tepat untuk menjaga tempo 120–160 WPM dan mengurangi filler words. Selesaikan tantangan latihan untuk mengumpulkan XP."}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isQuotaExhausted ? (
                <>
                  <Link
                    href="/materi"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#4F46E5] shadow-md transition hover:bg-indigo-50 sm:text-sm"
                  >
                    <BookOpen className="size-4" aria-hidden="true" />
                    <span>Pelajari Roadmap Materi</span>
                  </Link>
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-indigo-100 sm:text-sm">
                    <Clock
                      className="size-4 text-amber-300"
                      aria-hidden="true"
                    />
                    <span>Kuota Sesi Habis (0/{user.sessionsMax})</span>
                  </span>
                </>
              ) : (
                <>
                  <Link
                    href="/latihan"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#4F46E5] shadow-md transition hover:bg-indigo-50 sm:text-sm"
                  >
                    <Play className="size-4 fill-[#4F46E5]" aria-hidden="true" />
                    <span>Mulai Latihan Bicara</span>
                  </Link>
                  <Link
                    href="/materi"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/25 sm:text-sm"
                  >
                    <BookOpen className="size-4" aria-hidden="true" />
                    <span>Lanjut Roadmap</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="hidden shrink-0 lg:flex lg:flex-col lg:items-end lg:gap-3">
            <div className="rounded-2xl border border-white/25 bg-white/15 px-4 py-3 text-right backdrop-blur-md">
              <p className="text-xs font-bold text-white">
                Semangat belajar, ya!
              </p>
              <p className="mt-0.5 text-[11px] text-indigo-100">
                Latihan rutin 5 menit setiap hari
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-indigo-50 backdrop-blur-xs">
              <Sparkles className="size-4 text-cyan-300" aria-hidden="true" />
              <span>{user.xp} Total XP</span>
            </div>
          </div>
        </div>
      </section>

      {/* Kartu Kuota Harian khusus tampilan Mobile/Tablet (di desktop tampil di sidebar) */}
      <div className="flex flex-col gap-3 rounded-[20px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:p-5 lg:hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Kuota Harian
          </span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <Clock className="size-3" aria-hidden="true" /> Reset 01:00 WIB
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span>Sesi Latihan Rekam</span>
              <span className="text-[#4F46E5]">
                Sisa {user.sessionsLeft} dari {user.sessionsMax}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] transition-all"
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
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span>Feedback Analisis AI</span>
              <span className="text-[#8B5CF6]">
                Sisa {user.aiLeft} dari {user.aiMax}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] transition-all"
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-center gap-4 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
            <Award className="size-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Tingkat Kemampuan
            </p>
            <h3 className="truncate text-lg font-extrabold text-[#0F172A]">
              {levelLabel}
            </h3>
            <p className="text-xs font-semibold text-[#4F46E5]">
              {user.xp} Total XP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-[#06B6D4] ring-1 ring-cyan-100">
            <TrendingUp className="size-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Skor CI Terakhir
            </p>
            <h3 className="text-lg font-extrabold text-[#0F172A]">
              {latestResult
                ? `${latestResult.communicationIndex.toFixed(1)} / 100`
                : "—"}
            </h3>
            <p className="text-xs font-semibold text-cyan-700">
              {latestResult
                ? `Kategori: ${latestResult.kategori}`
                : "Belum ada sesi — mulai latihan pertama Anda"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:col-span-2 lg:col-span-1">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-[#8B5CF6] ring-1 ring-violet-100">
            <Sliders className="size-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Fokus Aspek</p>
            <h3 className="truncate text-lg font-extrabold text-[#0F172A]">
              {weakestAspect ? weakestAspect.label : "—"}
            </h3>
            <p className="text-xs font-semibold text-[#8B5CF6]">
              {weakestAspect
                ? `Sub-skor terendah sesi terakhir: ${weakestAspect.score.toFixed(1)}`
                : "Tentukan setelah latihan pertama Anda"}
            </p>
          </div>
        </div>
      </div>

      {/* Tantangan Latihan & Aktivitas Terbaru */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:p-6">
          {challengeCase ? (
            <>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                    Tantangan Latihan
                  </span>
                  <h3 className="mt-2 text-base font-extrabold text-[#0F172A] sm:text-lg">
                    {challengeCase.judul}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {challengeCase.promptBrief}
                  </p>
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    {challengeCase.kategori} • {challengeCase.difficulty} •
                    durasi maks {challengeCase.durasiMaks} detik
                  </p>
                </div>
                <span className="inline-flex shrink-0 self-start rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                  +25 XP
                </span>
              </div>
              {isQuotaExhausted ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-500 sm:w-auto sm:text-sm"
                >
                  <Clock className="size-4" aria-hidden="true" />
                  <span>Kuota Harian Habis — Reset 01:00 WIB</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartChallenge}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.24)] transition hover:brightness-105 sm:w-auto sm:text-sm"
                >
                  <Mic className="size-4" aria-hidden="true" />
                  <span>Mulai Rekam Tantangan</span>
                </button>
              )}
            </>
          ) : (
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                Tantangan Latihan
              </span>
              <h3 className="mt-2 text-base font-extrabold text-[#0F172A] sm:text-lg">
                Belum ada kasus latihan
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Belum ada kasus yang diterbitkan untuk tantangan latihan. Coba
                lagi nanti setelah kasus baru diterbitkan.
              </p>
            </div>
          )}
        </div>

        {/* Aktivitas Terbaru dari testSessions asli */}
        <div className="rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A] sm:text-base">
              <Zap className="size-4 text-[#4F46E5]" aria-hidden="true" />
              <span>Aktivitas Terbaru</span>
            </h3>
            <Link
              href="/riwayat"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] transition hover:underline"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentSessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
              Belum ada aktivitas latihan. Mulai sesi pertama Anda sekarang.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {recentSessions.map((session) => (
                <li
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#4F46E5]">
                      <Mic className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0F172A]">
                        {session.caseStudy?.judul || "Sesi Latihan Bicara"}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {formatWaktuSingkatWib(session.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    {session.result?.communicationIndex != null
                      ? session.result.communicationIndex.toFixed(0)
                      : "Selesai"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}