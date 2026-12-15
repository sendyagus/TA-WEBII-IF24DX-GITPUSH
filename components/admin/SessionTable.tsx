import type { RecentSessionItem } from "@/types";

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
  return (
    <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
      <h3 className="font-bold text-base text-slate-900">Sesi Tes Terbaru</h3>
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
            {sessions.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 px-3 text-center text-slate-500">
                  Belum ada sesi latihan yang tercatat.
                </td>
              </tr>
            )}
            {sessions.map((session) => (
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
                  {session.result?.kategori ?? "-"}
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
