import type { AdminStats as AdminStatsData } from "@/types";

// Kartu KPI ringkasan di dashboard admin.
// Data berasal dari GET /api/admin/data (field stats).
export function AdminStats({
  stats,
  materialsCount,
  isLoading = false,
}: {
  stats?: AdminStatsData & { totalMaterials?: number };
  materialsCount: number;
  isLoading?: boolean;
}) {
  if (isLoading && !stats) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2"
          >
            <div className="h-3 w-24 rounded bg-slate-200 animate-pulse" />
            <div className="h-7 w-14 rounded bg-slate-200 animate-pulse" />
            <div className="h-3 w-20 rounded bg-slate-100 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="p-4 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-[#4F46E5]">
        <span className="text-xs text-slate-600 font-semibold">
          Total Mahasiswa
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats?.totalUsers ?? "-"}
        </h3>
        <span className="text-[11px] text-slate-500">Akun mahasiswa aktif</span>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-[#8B5CF6]">
        <span className="text-xs text-slate-600 font-semibold">
          Total Sesi Latihan
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats?.totalSessions ?? "-"}
        </h3>
        <span className="text-[11px] text-slate-500">Sesi latihan tercatat</span>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-[#06B6D4]">
        <span className="text-xs text-slate-600 font-semibold">
          Modul Pembelajaran
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats ? `${stats.totalLessons} Lesson` : "-"}
        </h3>
        <span className="text-[11px] text-purple-700 font-bold">
          {stats
            ? `${stats.totalUnits} Unit · ${stats.totalMaterials ?? materialsCount} Materi`
            : ""}
        </span>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-emerald-500">
        <span className="text-xs text-slate-600 font-semibold">
          Bank Studi Kasus
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats?.totalCases ?? "-"}
        </h3>
        <span className="text-[11px] text-cyan-700 font-bold">
          Kasus untuk latihan mahasiswa
        </span>
      </div>
    </div>
  );
}
