"use client";

import { useState } from "react";
import type { RecentSessionItem } from "@/types";

function warnaKategori(kategori?: string | null): string {
  if (kategori === "Sangat Baik") return "bg-emerald-100 text-emerald-800";
  if (kategori === "Baik") return "bg-indigo-100 text-indigo-800";
  if (kategori === "Berkembang") return "bg-amber-100 text-amber-800";
  if (kategori === "Perlu Latihan") return "bg-red-100 text-red-800";
  return "bg-slate-100 text-slate-700";
}

function formatWaktuWib(value: Date | string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(date) + " WIB"
  );
}

// Tabel monitoring sesi latihan terbaru di dashboard admin.
// Data berasal dari GET /api/admin/data (field recentSessions).
export function SessionTable({
  sessions,
}: {
  sessions: RecentSessionItem[];
}) {
  const [cari, setCari] = useState("");
  const kata = cari.trim().toLowerCase();
  const tampil = kata
    ? sessions.filter(
        (session) =>
          (session.user?.nama ?? "").toLowerCase().includes(kata) ||
          (session.caseStudy?.judul ?? "").toLowerCase().includes(kata)
      )
    : sessions;
  return (
    <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-slate-900">Sesi Tes Terbaru</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {tampil.length} dari {sessions.length} sesi terakhir mahasiswa
          </p>
        </div>
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari mahasiswa / kasus..."
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/25"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-semibold">
              <th className="py-2.5 px-3">Mahasiswa</th>
              <th className="py-2.5 px-3">Kasus Studi</th>
              <th className="py-2.5 px-3">Skor CI</th>
              <th className="py-2.5 px-3">Kategori</th>
              <th className="py-2.5 px-3">Waktu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {tampil.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 px-3 text-center text-slate-500">
                  {sessions.length === 0
                    ? "Belum ada sesi latihan yang tercatat."
                    : "Tidak ada sesi yang cocok dengan pencarian."}
                </td>
              </tr>
            )}
            {tampil.map((session) => (
              <tr key={session.id}>
                <td className="py-2.5 px-3 font-semibold">
                  {session.user?.nama ?? "Pengguna"}
                </td>
                <td className="py-2.5 px-3">
                  {session.caseStudy?.judul ?? "Latihan Bebas"}
                </td>
                <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">
                  {session.result?.communicationIndex ?? "-"}
                </td>
                <td className="py-2.5 px-3">
                  {session.result?.kategori ? (
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${warnaKategori(session.result.kategori)}`}
                    >
                      {session.result.kategori}
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {formatWaktuWib(session.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
