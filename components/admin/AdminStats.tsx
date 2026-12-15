import type { AdminStats as AdminStatsData } from "@/types";

// Kartu KPI ringkasan di dashboard admin.
// Data berasal dari GET /api/admin/data (field stats).
export function AdminStats({
  stats,
  materialsCount,
}: {
  stats?: AdminStatsData & { totalMaterials?: number };
  materialsCount: number;
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
        <span className="text-xs text-slate-500 font-medium">
          Total Mahasiswa
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats?.totalUsers ?? "-"}
        </h3>
      </div>
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
        <span className="text-xs text-slate-500 font-medium">
          Total Sesi Latihan
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats?.totalSessions ?? "-"}
        </h3>
      </div>
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
        <span className="text-xs text-slate-500 font-medium">
          Modul Pembelajaran
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats ? `${stats.totalLessons} Lesson` : "-"}
        </h3>
        <span className="text-[10px] text-purple-600 font-bold">
          {stats
            ? `${stats.totalUnits} Unit · ${stats.totalMaterials ?? materialsCount} Materi`
            : ""}
        </span>
      </div>
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
        <span className="text-xs text-slate-500 font-medium">
          Bank Studi Kasus
        </span>
        <h3 className="text-2xl font-black text-slate-900 mt-1">
          {stats?.totalCases ?? "-"}
        </h3>
        <span className="text-[10px] text-cyan-600 font-bold">
          Kasus untuk latihan mahasiswa
        </span>
      </div>
    </div>
  );
}
