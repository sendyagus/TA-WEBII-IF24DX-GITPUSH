"use client";

import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, User, X } from "lucide-react";
import { StudentSidebar } from "@/components/layout/StudentSidebar";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { useCommunicationTest } from "@/components/practice/useCommunicationTest";

type PracticeContextValue = ReturnType<typeof useCommunicationTest>;

const PracticeContext = createContext<PracticeContextValue | null>(null);

function getHeaderCopy(pathname: string, displayName: string) {
  if (pathname.startsWith("/materi")) {
    return {
      title: displayName,
      subtitle: "Terus belajar dan capai progres terbaik Anda bersama TAMPIL AI!",
    };
  }
  if (pathname.startsWith("/latihan")) {
    return {
      title: displayName,
      subtitle:
        "Uji kemampuan komunikasi Anda dan lihat perkembangannya di sini!",
    };
  }
  if (pathname.startsWith("/riwayat")) {
    return {
      title: displayName,
      subtitle: "Pantau perkembangan kemampuan komunikasi Anda di sini!",
    };
  }
  if (pathname.startsWith("/profil")) {
    return {
      title: displayName,
      subtitle:
        "Kelola informasi profil, pengaturan privasi, dan hak akses data Anda.",
    };
  }
  return {
    title: `Halo, ${displayName}`,
    subtitle:
      "Terus belajar dan tingkatkan kemampuan komunikasi Anda bersama TAMPIL AI!",
  };
}

export function StudentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, setUser, lessons, showToast } = useTampilApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const testFlow = useCommunicationTest({
    user,
    setUser,
    onShowToast: showToast,
  });

  const completedLessonsCount = lessons.filter((l) => l.completed).length;
  const displayName = user.nama.trim() || "Mahasiswa TAMPIL";
  const initial = displayName.charAt(0).toUpperCase() || "M";
  const headerCopy = getHeaderCopy(pathname, displayName);

  return (
    <PracticeContext.Provider value={testFlow}>
      <div className="flex min-h-screen w-full flex-col bg-gradient-to-br from-[#F4F6FF] via-[#EEF2FF] to-[#F8FAFC] lg:flex-row">
        {/* Sidebar gelap penuh di desktop */}
        <div className="hidden lg:block lg:shrink-0">
          <StudentSidebar
            user={user}
            completedLessonsCount={completedLessonsCount}
            totalLessonsCount={lessons.length}
          />
        </div>

        {/* Area konten kanan (header terang + drawer mobile + main) */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-indigo-100/80 bg-[#F4F6FF]/85 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8 lg:py-4">
            <div className="flex items-center justify-between gap-3">
              {/* Kiri: Brand + Toggle di mobile, Salam pengguna di desktop */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((open) => !open)}
                  aria-expanded={sidebarOpen}
                  aria-controls="student-sidebar-panel"
                  className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-indigo-200/80 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-400 hover:text-[#4F46E5] lg:hidden"
                >
                  {sidebarOpen ? (
                    <X className="size-4" aria-hidden="true" />
                  ) : (
                    <Menu className="size-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {sidebarOpen ? "Tutup Menu" : "Menu Navigasi"}
                  </span>
                  <span className="sm:hidden">
                    {sidebarOpen ? "Tutup" : "Menu"}
                  </span>
                </button>

                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 lg:hidden"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#4F46E5] to-[#8B5CF6] text-sm font-extrabold text-white shadow-sm">
                    T
                  </span>
                  <span className="text-sm font-extrabold tracking-tight text-[#0F172A]">
                    TAMPIL
                  </span>
                </Link>

                <div className="hidden min-w-0 items-center gap-3.5 lg:flex">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 text-[#4F46E5] ring-1 ring-indigo-200/60">
                    <User className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold tracking-tight text-[#0F172A]">
                      {headerCopy.title}
                    </p>
                    <p className="truncate text-xs text-slate-600">
                      {headerCopy.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Kanan: Avatar inisial akun menuju Profil & Privasi */}
              <Link
                href="/profil"
                title={`Profil & Privasi — ${displayName}`}
                aria-label={`Buka Profil & Privasi ${displayName}`}
                className="flex shrink-0 items-center gap-2.5 rounded-full border border-indigo-200/70 bg-white/90 p-1 pr-1 shadow-2xs transition hover:border-[#4F46E5] hover:shadow-xs sm:pr-3"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#4F46E5] to-[#8B5CF6] text-sm font-extrabold text-white shadow-xs">
                  {initial}
                </span>
                <span className="hidden max-w-[140px] truncate text-xs font-bold text-[#0F172A] sm:inline">
                  {displayName}
                </span>
              </Link>
            </div>
          </header>

          {/* Drawer sidebar mobile (collapsible) */}
          {sidebarOpen ? (
            <div
              id="student-sidebar-panel"
              className="px-4 pt-3 sm:px-6 lg:hidden"
            >
              <StudentSidebar
                user={user}
                completedLessonsCount={completedLessonsCount}
                totalLessonsCount={lessons.length}
                onNavigate={() => setSidebarOpen(false)}
              />
            </div>
          ) : null}

          <main className="w-full min-w-0 flex-1 space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
            {children}
          </main>
        </div>
      </div>
    </PracticeContext.Provider>
  );
}

export function usePracticeFlow(): PracticeContextValue {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error("usePracticeFlow harus digunakan di dalam StudentShell.");
  }
  return ctx;
}