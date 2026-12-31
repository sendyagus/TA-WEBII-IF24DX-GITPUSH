"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Clock,
  Home,
  LogOut,
  Mic,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type { UserProfileState } from "@/types";

interface StudentSidebarProps {
  user: UserProfileState;
  completedLessonsCount: number;
  totalLessonsCount: number;
  onNavigate?: () => void;
}

export function StudentSidebar({
  user,
  completedLessonsCount,
  totalLessonsCount,
  onNavigate,
}: StudentSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const displayName = user.nama.trim() || "Mahasiswa TAMPIL";
  const initial = displayName.charAt(0).toUpperCase() || "M";
  const age =
    user.birthYear > 1900 ? new Date().getFullYear() - user.birthYear : null;
  const profileSubtitle = [
    user.status.trim() || "Peserta",
    age !== null && age > 0 ? `${age} thn` : null,
  ]
    .filter(Boolean)
    .join(" • ");

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        throw new Error("Logout gagal.");
      }
    } catch {
      setLogoutError(
        "Gagal keluar. Anda masih masuk; periksa koneksi lalu coba lagi."
      );
      setLoggingOut(false);
      return;
    }
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    {
      href: "/dashboard",
      label: "Home",
      icon: Home,
      active: pathname === "/" || pathname.startsWith("/dashboard"),
      badge: null as string | null,
    },
    {
      href: "/materi",
      label: "Roadmap Belajar",
      icon: BookOpen,
      active: pathname.startsWith("/materi"),
      badge:
        totalLessonsCount > 0
          ? `${completedLessonsCount}/${totalLessonsCount}`
          : null,
    },
    {
      href: "/latihan",
      label: "Communication Test",
      icon: Mic,
      active: pathname.startsWith("/latihan"),
      badge:
        user.sessionsMax > 0
          ? `${user.sessionsLeft}/${user.sessionsMax}`
          : null,
    },
    {
      href: "/riwayat",
      label: "Retest & Progress",
      icon: TrendingUp,
      active: pathname.startsWith("/riwayat"),
      badge: null as string | null,
    },
    {
      href: "/profil",
      label: "Profil & Privasi",
      icon: ShieldCheck,
      active: pathname.startsWith("/profil"),
      badge: null as string | null,
    },
  ];

  const sessionsPercent =
    user.sessionsMax > 0
      ? Math.min(100, Math.max(0, (user.sessionsLeft / user.sessionsMax) * 100))
      : 0;
  const aiPercent =
    user.aiMax > 0
      ? Math.min(100, Math.max(0, (user.aiLeft / user.aiMax) * 100))
      : 0;

  return (
    <aside className="relative flex w-full shrink-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-[#0F172A] via-[#121936] to-[#1A1B41] text-white shadow-[0_12px_32px_rgba(15,23,42,0.28)] lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:rounded-none">
      {/* Aksen cahaya lembut di sudut bawah sidebar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-16 size-56 rounded-full bg-[#4F46E5]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 right-0 size-40 rounded-full bg-[#8B5CF6]/20 blur-2xl"
      />

      <div className="relative z-10 flex h-full flex-col gap-5 p-4 sm:p-5 lg:overflow-y-auto">
        {/* Brand TAMPIL (Desktop) */}
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="hidden items-center gap-3 px-1 pb-2 lg:flex"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] text-lg font-extrabold tracking-tight text-white shadow-[0_6px_18px_rgba(79,70,229,0.45)]">
            T
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-white">
              TAMPIL
            </p>
            <p className="truncate text-[11px] font-medium text-indigo-200/75">
              AI Communication Coach
            </p>
          </div>
        </Link>

        {/* Ringkasan profil singkat di mobile */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4F46E5] to-[#8B5CF6] text-sm font-extrabold text-white shadow-sm">
              {initial}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">
                {displayName}
              </h2>
              <p className="truncate text-xs text-slate-300/80">
                {profileSubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Navigasi Utama */}
        <nav className="flex flex-col gap-1.5" aria-label="Navigasi Utama">
          {navItems.map(({ href, label, icon: Icon, active, badge }) => (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`group flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7C3AED] text-white shadow-[0_8px_20px_rgba(79,70,229,0.4)]"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`size-[18px] shrink-0 transition ${
                    active
                      ? "text-white"
                      : "text-indigo-200/75 group-hover:text-white"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </span>

              {badge ? (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-indigo-500/20 text-indigo-200"
                  }`}
                >
                  {badge}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
            <span>{loggingOut ? "Keluar…" : "Keluar"}</span>
          </button>
          {logoutError ? (
            <p
              role="alert"
              className="mt-1.5 px-3.5 text-xs font-semibold text-rose-300"
            >
              {logoutError}
            </p>
          ) : null}
        </div>

        {/* Ringkasan Kuota Harian (Desktop Sidebar) */}
        <div className="mt-auto hidden flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs lg:flex">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200/80">
              Kuota Harian
            </span>
            <span className="flex items-center gap-1 text-[10px] font-medium text-slate-300/80">
              <Clock className="size-3" aria-hidden="true" /> Reset 01:00 WIB
            </span>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px] font-semibold">
              <span className="text-slate-200">Sesi Latihan Rekam</span>
              <span className="tabular-nums text-indigo-200">
                {user.sessionsLeft}/{user.sessionsMax}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] transition-all"
                style={{ width: `${sessionsPercent}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px] font-semibold">
              <span className="text-slate-200">Feedback Analisis AI</span>
              <span className="tabular-nums text-purple-200">
                {user.aiLeft}/{user.aiMax}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] transition-all"
                style={{ width: `${aiPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}