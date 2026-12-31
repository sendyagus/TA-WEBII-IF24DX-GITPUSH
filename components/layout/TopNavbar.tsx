"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserCog } from "lucide-react";

interface TopNavbarProps {
  onLoginClick?: () => void;
}

export function TopNavbar({ onLoginClick }: TopNavbarProps) {
  const pathname = usePathname();

  if (pathname === "/" || pathname === "/login" || pathname === "/register") return null;

  const isStudentRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/materi") ||
    pathname.startsWith("/latihan") ||
    pathname.startsWith("/riwayat") ||
    pathname.startsWith("/profil");

  // Area mahasiswa memakai sidebar gelap penuh & header atas terang dari StudentShell.
  if (isStudentRoute) return null;

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-md">
      <div className="max-w-none px-6 h-14 flex items-center justify-between gap-3">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-tampil-primary-grad flex items-center justify-center font-extrabold text-lg tracking-tight shadow">
            T
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-sm sm:text-base">
                TAMPIL
              </span>
            </div>
            <p className="text-[11px] text-slate-400">AI Communication Coach</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={onLoginClick}
            className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <UserCog className="w-3.5 h-3.5 text-cyan-400" />
            login
          </button>
        </div>
      </div>
    </header>
  );
}
