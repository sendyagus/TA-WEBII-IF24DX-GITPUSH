"use client";

import { useState } from "react";
import type { LearningMaterial, Lesson, Unit } from "@/types";
import {
  Field,
  FormButtons,
  RowActions,
  SectionHeader,
  StatusBadge,
  StatusSelect,
  inputClass,
} from "./admin-ui";

// Pengelolaan kurikulum admin: Unit, Lesson, dan Materi (Video/Artikel/Kuis).
// Dipisah dari AdminDashboard supaya dashboard tinggal merakit panelnya.

export type CurriculumResource = "units" | "lessons" | "materials";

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

// Nomor urutan terkecil yang belum dipakai, untuk usulan awal form tambah.
function nextUrutan(used: number[]): string {
  const taken = new Set(used);
  let n = 1;
  while (taken.has(n)) n += 1;
  return String(n);
}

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

const emptyUnitForm = (urutan = "1"): UnitForm => ({
  id: null,
  nama: "",
  konteks: "",
  urutan,
  status: "DRAFT",
});
const emptyLessonForm = (unitId = "", urutan = "1"): LessonForm => ({
  id: null,
  unitId,
  judul: "",
  urutan,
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

interface CurriculumManagerProps {
  units: Unit[];
  lessons: Lesson[];
  materials: LearningMaterial[];
  isLoading: boolean;
  busy: string | null;
  onMutate: (
    resource: CurriculumResource,
    id: string | null,
    payload: Record<string, unknown>
  ) => Promise<boolean>;
  onDelete: (resource: CurriculumResource, id: string, nama: string) => void;
}

export function CurriculumManager({
  units,
  lessons,
  materials,
  isLoading,
  busy,
  onMutate,
  onDelete,
}: CurriculumManagerProps) {
  const [openForm, setOpenForm] = useState<CurriculumResource | null>(null);
  const [unitForm, setUnitForm] = useState<UnitForm>(emptyUnitForm);
  const [lessonForm, setLessonForm] = useState<LessonForm>(() =>
    emptyLessonForm()
  );
  const [materialForm, setMaterialForm] = useState<MaterialForm>(() =>
    emptyMaterialForm()
  );

  const unitName = (id: string) =>
    units.find((u) => u.id === id)?.nama ?? "(unit tidak ditemukan)";
  const lessonTitle = (id: string) =>
    lessons.find((l) => l.id === id)?.judul ?? "(lesson tidak ditemukan)";

  async function submitUnit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onMutate("units", unitForm.id, {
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
    const ok = await onMutate("lessons", lessonForm.id, {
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
    const ok = await onMutate("materials", materialForm.id, {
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

  return (
    <>
        {/* ============================ UNIT ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <SectionHeader label="Unit" title="Manajemen Unit Kurikulum" onAdd={() => {
            setUnitForm(emptyUnitForm());
            setOpenForm("units");
          }} />

          {openForm === "units" && (
            <form
              onSubmit={submitUnit}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              <Field label="Nama unit *">
                <input required value={unitForm.nama} onChange={(e) => setUnitForm({ ...unitForm, nama: e.target.value })} placeholder="mis. Komunikasi Sehari-hari" className={inputClass} />
              </Field>
              <Field label="Konteks *" hint="Kelompok komunikasi unit ini, mis. Daily, Peer, atau Public Speaking.">
                <input required value={unitForm.konteks} onChange={(e) => setUnitForm({ ...unitForm, konteks: e.target.value })} placeholder="Daily Communication / Peer Communication / Public Speaking" className={inputClass} />
              </Field>
              <Field label="Urutan *" hint="Nomor urut tampil ke mahasiswa. Harus unik, tidak boleh sama dengan unit lain.">
                <input required type="number" min={1} max={100} step={1} value={unitForm.urutan} onChange={(e) => setUnitForm({ ...unitForm, urutan: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Status *" hint="Draft belum tampil ke mahasiswa, Published sudah terbit.">
                <StatusSelect value={unitForm.status} onChange={(v) => setUnitForm({ ...unitForm, status: v })} />
              </Field>
              <div className="sm:col-span-2">
                <FormButtons label="Unit" editing={unitForm.id !== null} busy={busy !== null} onCancel={() => { setUnitForm(emptyUnitForm()); setOpenForm(null); }} />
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
                      <RowActions busy={busy !== null} onDelete={() => onDelete("units", unit.id, unit.nama)} onEdit={() => {
                        setUnitForm({ id: unit.id, nama: unit.nama, konteks: unit.konteks, urutan: String(unit.urutan), status: unit.status ?? "DRAFT" });
                        setOpenForm("units");
                      }} />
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
          <SectionHeader label="Lesson" title="Manajemen Lesson (ADM-3)" addDisabled={units.length === 0} onAdd={() => {
            setLessonForm(emptyLessonForm(units[0]?.id ?? ""));
            setOpenForm("lessons");
          }} />
          {units.length === 0 && !isLoading && (
            <p className="text-xs text-slate-500">Buat unit terlebih dahulu sebelum menambah lesson.</p>
          )}

          {openForm === "lessons" && (
            <form
              onSubmit={submitLesson}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              <Field label="Unit *">
                <select required value={lessonForm.unitId} onChange={(e) => {
                  const unitId = e.target.value;
                  setLessonForm({
                    ...lessonForm,
                    unitId,
                    urutan:
                      lessonForm.id === null
                        ? nextUrutan(lessons.filter((l) => l.unitId === unitId).map((l) => l.urutan))
                        : lessonForm.urutan,
                  });
                }} className={inputClass}>
                  <option value="" disabled>Pilih unit</option>
                  {units.map((u) => (<option key={u.id} value={u.id}>{u.urutan}. {u.nama}</option>))}
                </select>
              </Field>
              <Field label="Judul lesson *">
                <input required value={lessonForm.judul} onChange={(e) => setLessonForm({ ...lessonForm, judul: e.target.value })} placeholder="mis. Mengurangi Kata Pengisi" className={inputClass} />
              </Field>
              <Field label="Urutan di dalam unit *" hint="Urutan lesson di dalam unitnya. Harus unik di unit yang sama, lesson terkunci sampai lesson sebelumnya selesai.">
                <input required type="number" min={1} max={100} step={1} value={lessonForm.urutan} onChange={(e) => setLessonForm({ ...lessonForm, urutan: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Target aspek CI *" hint="Aspek Communication Index yang dilatih lesson ini.">
                <select required value={lessonForm.targetAspek} onChange={(e) => setLessonForm({ ...lessonForm, targetAspek: e.target.value })} className={inputClass}>
                  {ASPECT_OPTIONS.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
                </select>
              </Field>
              <Field label="Status *">
                <StatusSelect value={lessonForm.status} onChange={(v) => setLessonForm({ ...lessonForm, status: v })} />
              </Field>
              <div className="sm:col-span-2">
                <FormButtons label="Lesson" editing={lessonForm.id !== null} busy={busy !== null} onCancel={() => { setLessonForm(emptyLessonForm(units[0]?.id ?? "")); setOpenForm(null); }} />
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
                      <RowActions busy={busy !== null} onDelete={() => onDelete("lessons", lesson.id, lesson.judul)} onEdit={() => {
                        setLessonForm({ id: lesson.id, unitId: lesson.unitId, judul: lesson.judul, urutan: String(lesson.urutan), targetAspek: String(lesson.targetAspek), status: lesson.status ?? "DRAFT" });
                        setOpenForm("lessons");
                      }} />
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
          <SectionHeader label="Materi" title="Manajemen Materi Pembelajaran" addDisabled={lessons.length === 0} onAdd={() => {
              setMaterialForm(emptyMaterialForm(lessons[0]?.id ?? ""));
              setOpenForm("materials");
            }} />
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
              <Field label="XP reward *" hint="XP yang didapat mahasiswa setelah materi selesai.">
                <input
                  required
                  type="number"
                  min={0}
                  max={500}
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
              <Field label="URL konten (video/tautan)" hint="Wajib diisi untuk materi Video yang diterbitkan (Published).">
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
                <Field label="Isi artikel" hint="Wajib diisi untuk materi Artikel yang diterbitkan (Published). Materi Kuis diisi soal lewat bagian Soal Kuis di bawah.">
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
                <StatusSelect value={materialForm.status} onChange={(v) => setMaterialForm({ ...materialForm, status: v })} />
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
                <FormButtons label="Materi" editing={materialForm.id !== null} busy={busy !== null} onCancel={() => {
                  setMaterialForm(emptyMaterialForm(lessons[0]?.id ?? ""));
                  setOpenForm(null);
                }} />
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
                      <RowActions
                        busy={busy !== null}
                        onDelete={() => onDelete("materials", material.id, material.judul)}
                        onEdit={() => {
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
                        }}
                      />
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

    </>
  );
}
