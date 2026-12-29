"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  RefreshCw,
  X,
} from "lucide-react";
import { AdminStats } from "./AdminStats";
import { CurriculumManager } from "./CurriculumManager";
import { SessionTable } from "./SessionTable";
import {
  Field,
  FormButtons,
  RowActions,
  SectionHeader,
  StatusBadge,
  StatusSelect,
  inputClass,
} from "./admin-ui";
import type {
  AdminStats as AdminStatsData,
  CaseStudy,
  LearningMaterial,
  Lesson,
  QuizQuestion,
  RecentSessionItem,
  Unit,
} from "@/types";

// ---------------------------------------------------------------------------
// Tipe data dari GET /api/admin/data (bentuk diperluas untuk CRUD)
// ---------------------------------------------------------------------------

interface AdminDataExtended {
  admin?: { id: string; nama: string; email: string; role: string };
  stats: AdminStatsData & { totalMaterials?: number };
  units: Unit[];
  lessons: Lesson[];
  materials: LearningMaterial[];
  quizQuestions?: QuizQuestion[];
  caseStudies: CaseStudy[];
  recentSessions: RecentSessionItem[];
}

type Resource = "units" | "lessons" | "materials" | "case-studies" | "quiz-questions";

const RESOURCE_LABEL: Record<Resource, string> = {
  units: "Unit",
  lessons: "Lesson",
  materials: "Materi",
  "case-studies": "Studi kasus",
  "quiz-questions": "Soal kuis",
};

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
  const [openCaseForm, setOpenCaseForm] = useState(false);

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

  async function handleDelete(
    resource: Resource,
    id: string,
    nama: string,
    keterangan?: string
  ) {
    const confirmed = window.confirm(
      `Hapus ${RESOURCE_LABEL[resource].toLowerCase()} "${nama}"?` +
        (keterangan ? ` ${keterangan}` : "") +
        " Tindakan ini tidak dapat dibatalkan."
    );
    if (!confirmed) return;
    await mutate(resource, id, null);
  }

  // --- Submit per resource -------------------------------------------------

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
      setOpenCaseForm(false);
    }
  }

  // --- Data turunan ----------------------------------------------------------

  const units = adminData?.units ?? [];
  const lessons = adminData?.lessons ?? [];
  const materials = adminData?.materials ?? [];
  const quizQuestions = adminData?.quizQuestions ?? [];
  const caseStudies = adminData?.caseStudies ?? [];
  const recentSessions = adminData?.recentSessions ?? [];
  const stats = adminData?.stats;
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
              Pengelolaan kurikulum mikro, bank kasus studi, dan monitoring
              sesi latihan mahasiswa.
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
        <AdminStats stats={stats} materialsCount={materials.length} isLoading={isLoading} />

        <CurriculumManager
          units={units}
          lessons={lessons}
          materials={materials}
          quizQuestions={quizQuestions}
          isLoading={isLoading}
          busy={busy}
          onMutate={mutate}
          onDelete={handleDelete}
        />

        {/* ========================= STUDI KASUS ========================= */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <SectionHeader
            label="Studi kasus"
            title="Bank Kasus Studi Test & Retest (ADM-8)"
            onAdd={() => {
              setCaseForm(emptyCaseForm());
              setOpenCaseForm(true);
            }}
          />

          {openCaseForm && (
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
                <StatusSelect value={caseForm.status} onChange={(v) => setCaseForm({ ...caseForm, status: v })} />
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
                <FormButtons label="Studi kasus" editing={caseForm.id !== null} busy={busy !== null} onCancel={() => {
                    setCaseForm(emptyCaseForm());
                    setOpenCaseForm(false);
                  }} />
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
                  <RowActions busy={busy !== null} onDelete={() => void handleDelete("case-studies", cs.id, cs.judul)} onEdit={() => {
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
                    setOpenCaseForm(true);
                  }} />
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
        <SessionTable sessions={recentSessions} />
      </div>
    </div>
  );
}
