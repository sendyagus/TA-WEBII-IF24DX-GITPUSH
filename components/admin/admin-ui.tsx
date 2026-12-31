"use client";

import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";

// Potongan UI kecil yang dipakai bersama panel admin (kurikulum, studi kasus).

export const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published (terbit)" },
  { value: "UNPUBLISHED", label: "Unpublished (diturunkan)" },
];

export function statusLabel(value?: string): string {
  return STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value ?? "-";
}

export const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/25";

export function Field({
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
      {hint && <span className="block text-[11px] text-slate-600">{hint}</span>}
    </label>
  );
}

export function StatusBadge({ status }: { status?: string }) {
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

export function StatusSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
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
}

export function FormButtons({
  label,
  editing,
  busy,
  onCancel,
}: {
  label: string;
  editing: boolean;
  busy: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#4338CA] disabled:opacity-60"
      >
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {editing ? `Simpan Perubahan ${label}` : `Tambah ${label}`}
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

export function SectionHeader({
  label,
  title,
  onAdd,
  addDisabled = false,
}: {
  label: string;
  title: string;
  onAdd: () => void;
  addDisabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold text-base text-slate-900">{title}</h3>
      <button
        type="button"
        disabled={addDisabled}
        onClick={onAdd}
        className="inline-flex items-center gap-1 rounded-xl bg-[#4F46E5] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="h-3.5 w-3.5" /> Tambah {label}
      </button>
    </div>
  );
}

export function RowActions({
  busy,
  onEdit,
  onDelete,
  nama,
}: {
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  nama?: string;
}) {
  return (
    <div className="flex gap-1.5">
      <button
        type="button"
        aria-label={nama ? `Ubah ${nama}` : "Ubah"}
        title={nama ? `Ubah ${nama}` : undefined}
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 transition hover:bg-indigo-100"
      >
        <Pencil className="h-3 w-3" /> Ubah
      </button>
      <button
        type="button"
        aria-label={nama ? `Hapus ${nama}` : "Hapus"}
        title={nama ? `Hapus ${nama}` : undefined}
        disabled={busy}
        onClick={onDelete}
        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
      >
        <Trash2 className="h-3 w-3" /> Hapus
      </button>
    </div>
  );
}
