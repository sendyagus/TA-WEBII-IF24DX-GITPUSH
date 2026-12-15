"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import type {
  AdminStats,
  CaseStudy,
  LearningMaterial,
  Lesson,
  RecentSessionItem,
  Unit,
} from "@/types";

// ---------------------------------------------------------------------------
// Tipe data dari GET /api/admin/data (bentuk diperluas untuk CRUD)
// ---------------------------------------------------------------------------

interface AdminDataExtended {
  admin?: { id: string; nama: string; email: string; role: string };
  stats: AdminStats & { totalMaterials?: number };
  units: Unit[];
  lessons: Lesson[];
  materials: LearningMaterial[];
  caseStudies: CaseStudy[];
  recentSessions: RecentSessionItem[];
}

type Resource = "units" | "lessons" | "materials" | "case-studies";

const RESOURCE_LABEL: Record<Resource, string> = {
  units: "Unit",
  lessons: "Lesson",
  materials: "Materi",
  "case-studies": "Studi kasus",
};

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published (terbit)" },
  { value: "UNPUBLISHED", label: "Unpublished (diturunkan)" },
];

const ASPECT_OPTIONS = [
  { value: "KELANCARAN_JEDA", label: "Kelancaran & Jeda" },
  { value: "KEBERSIHAN_UCAPAN", label: "Kebersihan Ucapan" },
  { value: "TEMPO", label: "Tempo" },
  { value: "CAKUPAN_ISI", label: "Cakupan Isi" },
  { value: "STRUKTUR", label: "Struktur" },
];

const MATERIAL_TYPE_OPTIONS = [
  { value: "VIDEO", label: "Video" },
  { value: "ARTIKEL", label: "Artikel" },
  { value: "KUIS", label: "Kuis" },
];

function aspectLabel(value: string): string {
  return ASPECT_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

function statusLabel(value?: string): string {
  return STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value ?? "-";
}

// Poin kunci <-> teks sederhana: satu baris "Label: kata1, kata2"
function keyPointsToText(caseStudy: CaseStudy): string {
  return (caseStudy.keyPoints ?? [])
    .map((kp) => `${kp.label}: ${(kp.triggers ?? []).join(", ")}`)
    .join("\n");
}

function parseKeyPointsText(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const colon = line.indexOf(":");
      if (colon === -1) return { label: line, triggers: [] as string[] };
      return {
        label: line.slice(0, colon).trim(),
        triggers: line
          .slice(colon + 1)
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t !== ""),
      };
    })
    .filter((kp) => kp.label !== "");
}

// ---------------------------------------------------------------------------
// State form per resource
// ---------------------------------------------------------------------------

interface UnitForm {
  id: string | null;
  nama: string;
  konteks: string;
  urutan: string;
  status: string;
}
interface LessonForm {
  id: string | null;
  unitId: string;
  judul: string;
  urutan: string;
  targetAspek: string;
  status: string;
}
interface MaterialForm {
  id: string | null;
  lessonId: string;
  judul: string;
  tipe: string;
  deskripsi: string;
  contentUrl: string;
  isiArtikel: string;
  xpReward: string;
  isRequired: boolean;
  status: string;
}
interface CaseForm {
  id: string | null;
  judul: string;
  konteks: string;
  kategori: string;
  difficulty: string;
  durasiMaks: string;
  promptBrief: string;
  keyPointsText: string;
  status: string;
}

const emptyUnitForm = (): UnitForm => ({
  id: null,
  nama: "",
  konteks: "",
  urutan: "1",
  status: "DRAFT",
});
const emptyLessonForm = (unitId = ""): LessonForm => ({
  id: null,
  unitId,
  judul: "",
  urutan: "1",
  targetAspek: "KELANCARAN_JEDA",
  status: "DRAFT",
});
const emptyMaterialForm = (lessonId = ""): MaterialForm => ({
  id: null,
  lessonId,
  judul: "",
  tipe: "VIDEO",
  deskripsi: "",
  contentUrl: "",
  isiArtikel: "",
  xpReward: "5",
  isRequired: true,
  status: "DRAFT",
});
const emptyCaseForm = (): CaseForm => ({
  id: null,
  judul: "",
  konteks: "",
  kategori: "",
  difficulty: "Sedang",
  durasiMaks: "120",
  promptBrief: "",
  keyPointsText: "",
  status: "DRAFT",
});

// ---------------------------------------------------------------------------
// Komponen kecil
// ---------------------------------------------------------------------------

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/25";

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-800">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

function StatusBadge({ status }: { status?: string }) {
  const color =
    status === "PUBLISHED"
      ? "bg-emerald-100 text-emerald-800"
      : status === "UNPUBLISHED"
        ? "bg-red-100 text-red-800"
        : "bg-amber-100 text-amber-800";
  return (
    <span className={`px-2 py-0.5 rounded-full font-semibold ${color}`}>
      {statusLabel(status)}
    </span>
  );
}

interface AdminDashboardProps {
  adminName?: string;
  adminEmail?: string;
  onShowToast?: (msg: string) => void;
}

export function AdminDashboard({
  adminName,
  adminEmail,
  onShowToast,
}: AdminDashboardProps) {
  const router = useRouter();
  const [adminData, setAdminData] = useState<AdminDataExtended | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState<Resource | null>(null);

  const [unitForm, setUnitForm] = useState<UnitForm>(emptyUnitForm);
  const [lessonForm, setLessonForm] = useState<LessonForm>(() =>
    emptyLessonForm()
  );
  const [materialForm, setMaterialForm] = useState<MaterialForm>(() =>
    emptyMaterialForm()
  );
  const [caseForm, setCaseForm] = useState<CaseForm>(emptyCaseForm);

  const showNotice = useCallback(
    (ok: boolean, text: string) => {
      setNotice({ ok, text });
      onShowToast?.(text);
    },
    [onShowToast]
  );

  const fetchAdminData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      const json: unknown = await res.json().catch(() => null);
      const record =
        typeof json === "object" && json !== null
          ? (json as Record<string, unknown>)
          : {};
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok && record.success === true && record.data) {
        setAdminData(record.data as AdminDataExtended);
        setError(null);
      } else {
        setError(
          typeof record.message === "string"
            ? record.message
            : "Gagal memuat data admin dari server."
        );
      }
    } catch {
      setError("Tidak dapat terhubung ke server admin.");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sinkronisasi/fetch awal yang disengaja
    void fetchAdminData();
  }, [fetchAdminData]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    void fetchAdminData();
  };

  async function handleLogout() {
    setBusy("logout");
    try {
      const res = await fetch("/api/admin/auth/logout", { method: "POST" });
      if (!res.ok) {
        throw new Error("Logout gagal.");
      }
    } catch {
      setNotice({
        ok: false,
        text: "Gagal keluar. Kamu masih masuk sebagai admin; periksa koneksi lalu coba lagi.",
      });
      setBusy(null);
      return;
    }
    setBusy(null);
    router.push("/login");
    router.refresh();
  }

  /** Kirim mutasi CRUD; kembalikan true bila berhasil (data dimuat ulang). */
  async function mutate(
    resource: Resource,
    id: string | null,
    payload: Record<string, unknown> | null
  ): Promise<boolean> {
    const isDelete = payload === null;
    const url = id
      ? `/api/admin/content/${resource}/${id}`
      : `/api/admin/content/${resource}`;
    setBusy(`${resource}:${id ?? "baru"}`);
    try {
      const res = await fetch(url, {
        method: isDelete ? "DELETE" : id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        ...(isDelete ? {} : { body: JSON.stringify(payload) }),
      });
      const json: unknown = await res.json().catch(() => null);
      const record =
        typeof json === "object" && json !== null
          ? (json as Record<string, unknown>)
          : {};
      const message =
        typeof record.message === "string" ? record.message : null;
      if (res.status === 401) {
        router.push("/login");
        return false;
      }
      if (!res.ok || record.success === false) {
        showNotice(
          false,
          message ||
            `Gagal ${isDelete ? "menghapus" : "menyimpan"} ${RESOURCE_LABEL[resource].toLowerCase()}.`
        );
        return false;
      }
      showNotice(
        true,
        message ||
          `${RESOURCE_LABEL[resource]} berhasil ${isDelete ? "dihapus" : "disimpan"}.`
      );
      await fetchAdminData();
      return true;
    } catch {
      showNotice(false, "Tidak dapat terhubung ke server. Coba lagi.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(resource: Resource, id: string, nama: string) {
    const confirmed = window.confirm(
      `Hapus ${RESOURCE_LABEL[resource].toLowerCase()} "${nama}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;
    await mutate(resource, id, null);
  }

  // --- Submit per resource -------------------------------------------------

  async function submitUnit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await mutate("units", unitForm.id, {
      nama: unitForm.nama,
      konteks: unitForm.konteks,
      urutan: Number(unitForm.urutan),
      status: unitForm.status,
    });
    if (ok) {
      setUnitForm(emptyUnitForm());
      setOpenForm(null);
    }
  }

  async function submitLesson(e: React.FormEvent) {
    e.preventDefault();
    const ok = await mutate("lessons", lessonForm.id, {
      unitId: lessonForm.unitId,
      judul: lessonForm.judul,
      urutan: Number(lessonForm.urutan),
      targetAspek: lessonForm.targetAspek,
      status: lessonForm.status,
    });
    if (ok) {
      setLessonForm(emptyLessonForm(lessonForm.unitId));
      setOpenForm(null);
    }
  }

  async function submitMaterial(e: React.FormEvent) {
    e.preventDefault();
    const ok = await mutate("materials", materialForm.id, {
      lessonId: materialForm.lessonId,
      judul: materialForm.judul,
      tipe: materialForm.tipe,
      deskripsi: materialForm.deskripsi || null,
      contentUrl: materialForm.contentUrl || null,
      isiArtikel: materialForm.isiArtikel || null,
      xpReward: Number(materialForm.xpReward),
      isRequired: materialForm.isRequired,
      status: materialForm.status,
    });
    if (ok) {
      setMaterialForm(emptyMaterialForm(materialForm.lessonId));
      setOpenForm(null);
    }
  }

  async function submitCase(e: React.FormEvent) {
    e.preventDefault();
    const keyPoints = parseKeyPointsText(caseForm.keyPointsText);
    if (keyPoints.length === 0) {
      showNotice(
        false,
        "Poin kunci wajib diisi minimal satu baris, format: Label: kata1, kata2"
      );
      return;
    }
    const ok = await mutate("case-studies", caseForm.id, {
      judul: caseForm.judul,
      konteks: caseForm.konteks,
      kategori: caseForm.kategori,
      difficulty: caseForm.difficulty,
      durasiMaks: Number(caseForm.durasiMaks),
      promptBrief: caseForm.promptBrief,
      keyPoints,
      status: caseForm.status,
    });
    if (ok) {
      setCaseForm(emptyCaseForm());
      setOpenForm(null);
    }
  }

  // --- Data turunan ----------------------------------------------------------

  const units = adminData?.units ?? [];
  const lessons = adminData?.lessons ?? [];
  const materials = adminData?.materials ?? [];
  const caseStudies = adminData?.caseStudies ?? [];
  const recentSessions = adminData?.recentSessions ?? [];
  const stats = adminData?.stats;
  const unitName = (id: string) =>
    units.find((u) => u.id === id)?.nama ?? "(unit tidak ditemukan)";
  const lessonTitle = (id: string) =>
    lessons.find((l) => l.id === id)?.judul ?? "(lesson tidak ditemukan)";

  function formButtons(resource: Resource, editing: boolean, onCancel: () => void) {
    return (
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="submit"
          disabled={busy !== null}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#4338CA] disabled:opacity-60"
        >
          {busy !== null && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {editing
            ? `Simpan Perubahan ${RESOURCE_LABEL[resource]}`
            : `Tambah ${RESOURCE_LABEL[resource]}`}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" /> Batal
        </button>
      </div>
    );
  }

  function sectionHeader(
    resource: Resource,
    title: string,
    onAdd: () => void,
    addDisabled = false
  ) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-base text-slate-900">{title}</h3>
        <button
          type="button"
          disabled={addDisabled}
          onClick={onAdd}
          className="inline-flex items-center gap-1 rounded-xl bg-[#4F46E5] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah {RESOURCE_LABEL[resource]}
        </button>
      </div>
    );
  }

  function rowActions(
    resource: Resource,
    id: string,
    nama: string,
    onEdit: () => void
  ) {
    return (
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 transition hover:bg-indigo-100"
        >
          <Pencil className="h-3 w-3" /> Ubah
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void handleDelete(resource, id, nama)}
          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
        >
          <Trash2 className="h-3 w-3" /> Hapus
        </button>
      </div>
    );
  }

  const statusSelect = (
    value: string,
    onChange: (v: string) => void
  ) => (
    <select
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    >
      {STATUS_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="flex-1 w-full bg-[#F8FAFC] p-6 space-y-6">
      <div className="card-tampil p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
              Panel Pengelola Konten &amp; Kebijakan
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              Admin Web CMS (ADM-1 s/d ADM-10)
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Pengelolaan kurikulum mikro, bank kasus studi, monitoring API
              Groq, dan retensi data audio.
              {(adminName || adminData?.admin?.nama) && (
                <>
                  {" "}
                  Masuk sebagai{" "}
                  <strong>{adminName ?? adminData?.admin?.nama}</strong>
                  {(adminEmail ?? adminData?.admin?.email) &&
                    ` (${adminEmail ?? adminData?.admin?.email})`}
                  .
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isLoading && (
              <span className="px-3 py-1 bg-indigo-50 text-indigo-700 font-semibold text-xs rounded-full">
                Memuat data...
              </span>
            )}
            <span className="px-3 py-1 bg-purple-100 text-purple-800 font-bold text-xs rounded-full">
              Role: {adminData?.admin?.role ?? "admin"}
            </span>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={busy === "logout"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              {busy === "logout" ? "Keluar..." : "Keluar admin"}
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className={`flex items-start justify-between gap-3 p-3.5 rounded-2xl border text-xs ${
              notice.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            <span className="flex items-center gap-2">
              {notice.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {notice.text}
            </span>
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              onClick={() => setNotice(null)}
              className="shrink-0 font-bold"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={handleRetry}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 font-bold transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
          </div>
        )}

        {/* KPI Cards (ringkasan/overview) */}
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
                ? `${stats.totalUnits} Unit · ${stats.totalMaterials ?? materials.length} Materi`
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
              Retensi audio 30 hari
            </span>
          </div>
        </div>

        {/* ============================ UNIT ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          {sectionHeader("units", "Manajemen Unit Kurikulum", () => {
            setUnitForm(emptyUnitForm());
            setOpenForm("units");
          })}

          {openForm === "units" && (
            <form
              onSubmit={submitUnit}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              <Field label="Nama unit *">
                <input required value={unitForm.nama} onChange={(e) => setUnitForm({ ...unitForm, nama: e.target.value })} placeholder="mis. Komunikasi Sehari-hari" className={inputClass} />
              </Field>
              <Field label="Konteks *">
                <input required value={unitForm.konteks} onChange={(e) => setUnitForm({ ...unitForm, konteks: e.target.value })} placeholder="Daily Communication / Peer Communication / Public Speaking" className={inputClass} />
              </Field>
              <Field label="Urutan *">
                <input required type="number" min={1} step={1} value={unitForm.urutan} onChange={(e) => setUnitForm({ ...unitForm, urutan: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Status *">
                {statusSelect(unitForm.status, (v) => setUnitForm({ ...unitForm, status: v }))}
              </Field>
              <div className="sm:col-span-2">
                {formButtons("units", unitForm.id !== null, () => { setUnitForm(emptyUnitForm()); setOpenForm(null); })}
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-3">Urutan</th>
                  <th className="py-2.5 px-3">Nama Unit</th>
                  <th className="py-2.5 px-3">Konteks</th>
                  <th className="py-2.5 px-3">Lesson</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {units.map((unit) => (
                  <tr key={unit.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">{unit.urutan}</td>
                    <td className="py-2.5 px-3 font-semibold">{unit.nama}</td>
                    <td className="py-2.5 px-3">{unit.konteks}</td>
                    <td className="py-2.5 px-3">{unit.lessons?.length ?? lessons.filter((l) => l.unitId === unit.id).length}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={unit.status} /></td>
                    <td className="py-2.5 px-3">
                      {rowActions("units", unit.id, unit.nama, () => {
                        setUnitForm({ id: unit.id, nama: unit.nama, konteks: unit.konteks, urutan: String(unit.urutan), status: unit.status ?? "DRAFT" });
                        setOpenForm("units");
                      })}
                    </td>
                  </tr>
                ))}
                {!isLoading && units.length === 0 && (
                  <tr><td colSpan={6} className="py-4 px-3 text-slate-500">Belum ada unit. Klik &quot;Tambah Unit&quot; untuk membuat yang pertama.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ============================ LESSON ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          {sectionHeader("lessons", "Manajemen Lesson (ADM-3)", () => {
            setLessonForm(emptyLessonForm(units[0]?.id ?? ""));
            setOpenForm("lessons");
          }, units.length === 0)}
          {units.length === 0 && !isLoading && (
            <p className="text-xs text-slate-500">Buat unit terlebih dahulu sebelum menambah lesson.</p>
          )}

          {openForm === "lessons" && (
            <form
              onSubmit={submitLesson}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              <Field label="Unit *">
                <select required value={lessonForm.unitId} onChange={(e) => setLessonForm({ ...lessonForm, unitId: e.target.value })} className={inputClass}>
                  <option value="" disabled>Pilih unit</option>
                  {units.map((u) => (<option key={u.id} value={u.id}>{u.urutan}. {u.nama}</option>))}
                </select>
              </Field>
              <Field label="Judul lesson *">
                <input required value={lessonForm.judul} onChange={(e) => setLessonForm({ ...lessonForm, judul: e.target.value })} placeholder="mis. Mengurangi Kata Pengisi" className={inputClass} />
              </Field>
              <Field label="Urutan di dalam unit *">
                <input required type="number" min={1} step={1} value={lessonForm.urutan} onChange={(e) => setLessonForm({ ...lessonForm, urutan: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Target aspek CI *">
                <select required value={lessonForm.targetAspek} onChange={(e) => setLessonForm({ ...lessonForm, targetAspek: e.target.value })} className={inputClass}>
                  {ASPECT_OPTIONS.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
                </select>
              </Field>
              <Field label="Status *">
                {statusSelect(lessonForm.status, (v) => setLessonForm({ ...lessonForm, status: v }))}
              </Field>
              <div className="sm:col-span-2">
                {formButtons("lessons", lessonForm.id !== null, () => { setLessonForm(emptyLessonForm(units[0]?.id ?? "")); setOpenForm(null); })}
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-3">Judul Lesson</th>
                  <th className="py-2.5 px-3">Unit</th>
                  <th className="py-2.5 px-3">Urutan</th>
                  <th className="py-2.5 px-3">Target Aspek</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {lessons.map((lesson) => (
                  <tr key={lesson.id}>
                    <td className="py-2.5 px-3 font-semibold">{lesson.judul}</td>
                    <td className="py-2.5 px-3">{unitName(lesson.unitId)}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">{lesson.urutan}</td>
                    <td className="py-2.5 px-3">{aspectLabel(String(lesson.targetAspek))}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={lesson.status} /></td>
                    <td className="py-2.5 px-3">
                      {rowActions("lessons", lesson.id, lesson.judul, () => {
                        setLessonForm({ id: lesson.id, unitId: lesson.unitId, judul: lesson.judul, urutan: String(lesson.urutan), targetAspek: String(lesson.targetAspek), status: lesson.status ?? "DRAFT" });
                        setOpenForm("lessons");
                      })}
                    </td>
                  </tr>
                ))}
                {!isLoading && lessons.length === 0 && (
                  <tr><td colSpan={6} className="py-4 px-3 text-slate-500">Belum ada lesson.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ============================ MATERI ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          {sectionHeader(
            "materials",
            "Manajemen Materi Pembelajaran",
            () => {
              setMaterialForm(emptyMaterialForm(lessons[0]?.id ?? ""));
              setOpenForm("materials");
            },
            lessons.length === 0
          )}
          {lessons.length === 0 && !isLoading && (
            <p className="text-xs text-slate-500">
              Buat lesson terlebih dahulu sebelum menambah materi.
            </p>
          )}

          {openForm === "materials" && (
            <form
              onSubmit={submitMaterial}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              <Field label="Lesson *">
                <select
                  required
                  value={materialForm.lessonId}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, lessonId: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="" disabled>
                    Pilih lesson
                  </option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.judul} ({unitName(l.unitId)})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Judul materi *">
                <input
                  required
                  value={materialForm.judul}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, judul: e.target.value })
                  }
                  placeholder="mis. Video: Teknik Jeda yang Tepat"
                  className={inputClass}
                />
              </Field>
              <Field label="Tipe materi *">
                <select
                  required
                  value={materialForm.tipe}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, tipe: e.target.value })
                  }
                  className={inputClass}
                >
                  {MATERIAL_TYPE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="XP reward *">
                <input
                  required
                  type="number"
                  min={0}
                  step={1}
                  value={materialForm.xpReward}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, xpReward: e.target.value })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Deskripsi">
                <input
                  value={materialForm.deskripsi}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, deskripsi: e.target.value })
                  }
                  placeholder="Ringkasan singkat materi (opsional)"
                  className={inputClass}
                />
              </Field>
              <Field label="URL konten (video/tautan)">
                <input
                  value={materialForm.contentUrl}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, contentUrl: e.target.value })
                  }
                  placeholder="https://... (opsional)"
                  className={inputClass}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Isi artikel">
                  <textarea
                    rows={5}
                    value={materialForm.isiArtikel}
                    onChange={(e) =>
                      setMaterialForm({
                        ...materialForm,
                        isiArtikel: e.target.value,
                      })
                    }
                    placeholder="Teks artikel untuk materi tipe Artikel (opsional)"
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Status *">
                {statusSelect(materialForm.status, (v) =>
                  setMaterialForm({ ...materialForm, status: v })
                )}
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={materialForm.isRequired}
                  onChange={(e) =>
                    setMaterialForm({
                      ...materialForm,
                      isRequired: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#4F46E5]"
                />
                Wajib dikerjakan mahasiswa
              </label>
              <div className="sm:col-span-2">
                {formButtons("materials", materialForm.id !== null, () => {
                  setMaterialForm(emptyMaterialForm(lessons[0]?.id ?? ""));
                  setOpenForm(null);
                })}
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-3">Judul Materi</th>
                  <th className="py-2.5 px-3">Lesson</th>
                  <th className="py-2.5 px-3">Tipe</th>
                  <th className="py-2.5 px-3">XP</th>
                  <th className="py-2.5 px-3">Wajib</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {materials.map((material) => (
                  <tr key={material.id}>
                    <td className="py-2.5 px-3 font-semibold">{material.judul}</td>
                    <td className="py-2.5 px-3">{lessonTitle(material.lessonId)}</td>
                    <td className="py-2.5 px-3">
                      {MATERIAL_TYPE_OPTIONS.find((o) => o.value === material.tipe)
                        ?.label ?? material.tipe}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">
                      {material.xpReward}
                    </td>
                    <td className="py-2.5 px-3">
                      {material.isRequired ? "Ya" : "Tidak"}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={material.status} />
                    </td>
                    <td className="py-2.5 px-3">
                      {rowActions("materials", material.id, material.judul, () => {
                        setMaterialForm({
                          id: material.id,
                          lessonId: material.lessonId,
                          judul: material.judul,
                          tipe: material.tipe,
                          deskripsi: material.deskripsi ?? "",
                          contentUrl: material.contentUrl ?? "",
                          isiArtikel: material.isiArtikel ?? "",
                          xpReward: String(material.xpReward),
                          isRequired: material.isRequired,
                          status: material.status ?? "DRAFT",
                        });
                        setOpenForm("materials");
                      })}
                    </td>
                  </tr>
                ))}
                {!isLoading && materials.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-4 px-3 text-slate-500">
                      Belum ada materi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ========================= STUDI KASUS ========================= */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          {sectionHeader("case-studies", "Bank Kasus Studi Test & Retest (ADM-8)", () => {
            setCaseForm(emptyCaseForm());
            setOpenForm("case-studies");
          })}

          {openForm === "case-studies" && (
            <form
              onSubmit={submitCase}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              <Field label="Judul studi kasus *">
                <input
                  required
                  value={caseForm.judul}
                  onChange={(e) => setCaseForm({ ...caseForm, judul: e.target.value })}
                  placeholder="mis. Meminta Perpanjangan Tenggat ke Dosen"
                  className={inputClass}
                />
              </Field>
              <Field label="Konteks *">
                <input
                  required
                  value={caseForm.konteks}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, konteks: e.target.value })
                  }
                  placeholder="Daily / Peer / Public Speaking"
                  className={inputClass}
                />
              </Field>
              <Field label="Kategori *">
                <input
                  required
                  value={caseForm.kategori}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, kategori: e.target.value })
                  }
                  placeholder="mis. Akademik"
                  className={inputClass}
                />
              </Field>
              <Field label="Tingkat kesulitan *">
                <select
                  required
                  value={caseForm.difficulty}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, difficulty: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="Mudah">Mudah</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Sulit">Sulit</option>
                </select>
              </Field>
              <Field label="Durasi maksimum (detik, 30-120) *">
                <input
                  required
                  type="number"
                  min={30}
                  max={120}
                  step={1}
                  value={caseForm.durasiMaks}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, durasiMaks: e.target.value })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Status *">
                {statusSelect(caseForm.status, (v) =>
                  setCaseForm({ ...caseForm, status: v })
                )}
              </Field>
              <div className="sm:col-span-2">
                <Field label="Prompt brief *">
                  <textarea
                    required
                    rows={4}
                    value={caseForm.promptBrief}
                    onChange={(e) =>
                      setCaseForm({ ...caseForm, promptBrief: e.target.value })
                    }
                    placeholder="Skenario yang dibaca mahasiswa sebelum merekam jawaban..."
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Poin kunci (key points) *"
                  hint="Satu poin per baris dengan format: Label: kata1, kata2 — kata setelah titik dua adalah kata pemicu yang dicari di transkrip."
                >
                  <textarea
                    required
                    rows={5}
                    value={caseForm.keyPointsText}
                    onChange={(e) =>
                      setCaseForm({ ...caseForm, keyPointsText: e.target.value })
                    }
                    placeholder={
                      "Salam pembuka: selamat pagi, assalamualaikum\nAlasan keterlambatan: sakit, kendala, maaf\nUsulan tenggat baru: besok, minggu depan, izin"
                    }
                    className={`${inputClass} font-mono`}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                {formButtons("case-studies", caseForm.id !== null, () => {
                  setCaseForm(emptyCaseForm());
                  setOpenForm(null);
                })}
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {caseStudies.map((cs) => (
              <div
                key={cs.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex flex-wrap justify-between gap-2 font-semibold">
                  <span className="text-indigo-600">
                    {cs.konteks} · {cs.kategori}
                  </span>
                  <span className="text-slate-500">
                    {cs.difficulty} · maks {cs.durasiMaks} dtk
                  </span>
                </div>
                <h5 className="font-bold text-slate-900">{cs.judul}</h5>
                <p className="text-slate-600 line-clamp-2">{cs.promptBrief}</p>
                <p className="text-slate-500">
                  {(cs.keyPoints ?? []).length} poin kunci:{" "}
                  {(cs.keyPoints ?? []).map((kp) => kp.label).join(", ")}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <StatusBadge status={cs.status} />
                  {rowActions("case-studies", cs.id, cs.judul, () => {
                    setCaseForm({
                      id: cs.id,
                      judul: cs.judul,
                      konteks: cs.konteks,
                      kategori: cs.kategori,
                      difficulty: cs.difficulty,
                      durasiMaks: String(cs.durasiMaks),
                      promptBrief: cs.promptBrief,
                      keyPointsText: keyPointsToText(cs),
                      status: cs.status ?? "DRAFT",
                    });
                    setOpenForm("case-studies");
                  })}
                </div>
              </div>
            ))}
            {!isLoading && caseStudies.length === 0 && (
              <p className="text-xs text-slate-500">
                Belum ada studi kasus. Klik &quot;Tambah Studi kasus&quot; untuk
                membuat yang pertama.
              </p>
            )}
          </div>
        </div>

        {/* Sesi Tes Terbaru */}
        {recentSessions.length > 0 && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Sesi Tes Terbaru
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Mahasiswa</th>
                    <th className="py-2.5 px-3">Kasus Studi</th>
                    <th className="py-2.5 px-3">Skor CI</th>
                    <th className="py-2.5 px-3">Kategori</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentSessions.map((session) => (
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
