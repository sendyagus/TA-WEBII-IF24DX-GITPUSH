"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, Home, LogOut, Map, Mic, TrendingUp, UserCog } from "lucide-react";
import type { UserProfileState } from "@/types";

interface StudentSidebarProps {
  user: UserProfileState;
  completedLessonsCount: number;
  totalLessonsCount: number;
}

export function StudentSidebar({
  user,
  completedLessonsCount,
  totalLessonsCount,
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
        "Gagal keluar. Kamu masih masuk; periksa koneksi lalu coba lagi."
      );
      setLoggingOut(false);
      return;
    }
    router.push("/login");
    router.refresh();
  }

  const isHomeActive = pathname === "/" || pathname.startsWith("/dashboard");
  const isMateriActive = pathname.startsWith("/materi");
  const isLatihanActive = pathname.startsWith("/latihan");
  const isRiwayatActive = pathname.startsWith("/riwayat");
  const isProfilActive = pathname.startsWith("/profil");

  return (
    <aside className="flex flex-col w-full lg:w-72 shrink-0 gap-4 lg:gap-5 lg:sticky lg:top-[76px] lg:self-start lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto">
      <div className="card-tampil p-4 sm:p-5 flex flex-col gap-3.5 sm:gap-4">
        <div className="flex items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-tampil-primary-grad text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-sm shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-sm text-slate-900 truncate">
                {displayName}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {profileSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition disabled:opacity-60 shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>{loggingOut ? "Keluar…" : "Keluar"}</span>
          </button>
        </div>

        <nav
          className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          aria-label="Navigasi Utama"
        >
          <Link
            href="/dashboard"
            className={`flex items-center gap-2.5 lg:gap-3 px-3.5 lg:px-4 py-2.5 lg:py-3 rounded-2xl font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition ${
              isHomeActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-700 hover:bg-indigo-50"
            }`}
          >
            <Home className="w-4 h-4 lg:w-5 lg:h-5" />
            <span>Home</span>
          </Link>
          <Link
            href="/materi"
            className={`flex items-center justify-between gap-2 px-3.5 lg:px-4 py-2.5 lg:py-3 rounded-2xl font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition ${
              isMateriActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-700 hover:bg-indigo-50"
            }`}
          >
            <div className="flex items-center gap-2.5 lg:gap-3">
              <span>Roadmap Belajar</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
              {completedLessonsCount}/{totalLessonsCount}
            </span>
          </Link>
          <Link
            href="/latihan"
            className={`flex items-center justify-between gap-2 px-3.5 lg:px-4 py-2.5 lg:py-3 rounded-2xl font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition ${
              isLatihanActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-700 hover:bg-indigo-50"
            }`}
          >
            <div className="flex items-center gap-2.5 lg:gap-3">
              <Mic className="w-4 h-4 lg:w-5 lg:h-5" />
              <span>Communication Test</span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
              {user.sessionsLeft}/{user.sessionsMax}
            </span>
          </Link>
          <Link
            href="/riwayat"
            className={`flex items-center justify-between gap-2 px-3.5 lg:px-4 py-2.5 lg:py-3 rounded-2xl font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition ${
              isRiwayatActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-700 hover:bg-indigo-50"
            }`}
          >
            <div className="flex items-center gap-2.5 lg:gap-3">
              <TrendingUp className="w-4 h-4 lg:w-5 lg:h-5" />
              <span>Retest &amp; Progress</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500"></span>
          </Link>
          <Link
            href="/profil"
            className={`flex items-center gap-2.5 lg:gap-3 px-3.5 lg:px-4 py-2.5 lg:py-3 rounded-2xl font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition ${
              isProfilActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-700 hover:bg-indigo-50"
            }`}
          >
            <UserCog className="w-4 h-4 lg:w-5 lg:h-5" />
            <span>Profil &amp; Privasi</span>
          </Link>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="hidden lg:flex w-full items-center gap-3 rounded-2xl border-t border-slate-200 px-4 py-3 pt-4 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="w-5 h-5" />
          <span>{loggingOut ? "Keluar…" : "Keluar"}</span>
        </button>
        {logoutError && (
          <p role="alert" className="px-4 text-xs font-semibold text-rose-600">
            {logoutError}
          </p>
        )}
      </div>

      {/* Daily Quota Card (Desktop Sidebar) */}
      <div className="hidden lg:flex card-tampil p-5 flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Kuota Harian
          </span>
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Reset 01:00 WIB
          </span>
        </div>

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
            ></div>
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
            ></div>
          </div>
        </div>
      </div>
    </aside>
  );
}