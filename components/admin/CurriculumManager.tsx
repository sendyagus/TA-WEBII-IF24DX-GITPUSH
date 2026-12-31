"use client";

import { useState } from "react";
import type { LearningMaterial, Lesson, QuizQuestion, Unit } from "@/types";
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

export type CurriculumResource = "units" | "lessons" | "materials" | "quiz-questions";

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

interface QuizForm {
  id: string | null;
  materialId: string;
  pertanyaan: string;
  opsi: string[];
  jawabanBenar: number;
  penjelasan: string;
  status: string;
}

const emptyQuizForm = (materialId = ""): QuizForm => ({
  id: null,
  materialId,
  pertanyaan: "",
  opsi: ["", ""],
  jawabanBenar: 0,
  penjelasan: "",
  status: "DRAFT",
});

interface CurriculumManagerProps {
  units: Unit[];
  lessons: Lesson[];
  materials: LearningMaterial[];
  quizQuestions: QuizQuestion[];
  isLoading: boolean;
  busy: string | null;
  onMutate: (
    resource: CurriculumResource,
    id: string | null,
    payload: Record<string, unknown>
  ) => Promise<boolean>;
  onDelete: (
    resource: CurriculumResource,
    id: string,
    nama: string,
    keterangan?: string
  ) => void;
}

export function CurriculumManager({
  units,
  lessons,
  materials,
  quizQuestions,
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
  const [quizForm, setQuizForm] = useState<QuizForm>(() => emptyQuizForm());
  const [openQuizForm, setOpenQuizForm] = useState(false);
  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState("SEMUA");

  const unitName = (id: string) =>
    units.find((u) => u.id === id)?.nama ?? "(unit tidak ditemukan)";
  const lessonTitle = (id: string) =>
    lessons.find((l) => l.id === id)?.judul ?? "(lesson tidak ditemukan)";

  const quizMaterials = materials.filter((m) => m.tipe === "KUIS");

  const kata = cari.trim().toLowerCase();
  const cocok = (teks: string, status?: string) =>
    (kata === "" || teks.toLowerCase().includes(kata)) &&
    (filterStatus === "SEMUA" || status === filterStatus);
  const filteredUnits = units.filter((u) => cocok(`${u.nama} ${u.konteks}`, u.status));
  const filteredLessons = lessons.filter((l) =>
    cocok(`${l.judul} ${unitName(l.unitId)}`, l.status)
  );
  const filteredMaterials = materials.filter((m) =>
    cocok(`${m.judul} ${lessonTitle(m.lessonId)} ${m.tipe}`, m.status)
  );
  const filteredQuiz = quizQuestions.filter((q) =>
    cocok(
      `${q.pertanyaan} ${materials.find((m) => m.id === q.materialId)?.judul ?? ""}`,
      q.status
    )
  );
  const sedangFilter = kata !== "" || filterStatus !== "SEMUA";

  async function submitQuiz(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onMutate("quiz-questions", quizForm.id, {
      materialId: quizForm.materialId,
      pertanyaan: quizForm.pertanyaan,
      opsi: quizForm.opsi.map((o) => o.trim()),
      jawabanBenar: quizForm.jawabanBenar,
      penjelasan: quizForm.penjelasan || null,
      status: quizForm.status,
    });
    if (ok) {
      setQuizForm(emptyQuizForm(quizForm.materialId));
      setOpenQuizForm(false);
    }
  }

  async function submitUnit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onMutate("units", unitForm.id, {
      nama: unitForm.nama,
      konteks: unitForm.konteks,
      urutan: Number(unitForm.urutan),
      status: unitForm.status,
    });
    if (ok) {
      setUnitForm(
        emptyUnitForm(
          nextUrutan([...units.map((u) => u.urutan), Number(unitForm.urutan)])
        )
      );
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
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <label className="min-w-56 flex-1 space-y-1.5">
            <span className="text-xs font-semibold text-slate-800">Cari kurikulum</span>
            <input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Nama unit, judul lesson/materi, atau pertanyaan soal..."
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-800">Filter status</span>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={inputClass}>
              <option value="SEMUA">Semua status</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published (terbit)</option>
              <option value="UNPUBLISHED">Unpublished (diturunkan)</option>
            </select>
          </label>
          {sedangFilter && (
            <button type="button" onClick={() => { setCari(""); setFilterStatus("SEMUA"); }} className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50">
              Hapus filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Unit", total: units.length, terbit: units.filter((u) => u.status === "PUBLISHED").length, warna: "border-t-[#4F46E5]" },
            { label: "Lesson", total: lessons.length, terbit: lessons.filter((l) => l.status === "PUBLISHED").length, warna: "border-t-[#8B5CF6]" },
            { label: "Materi", total: materials.length, terbit: materials.filter((m) => m.status === "PUBLISHED").length, warna: "border-t-[#06B6D4]" },
            { label: "Soal kuis", total: quizQuestions.length, terbit: quizQuestions.filter((q) => q.status === "PUBLISHED").length, warna: "border-t-[#4F46E5]" },
          ].map((k) => (
            <div key={k.label} className={`rounded-2xl border border-slate-200 border-t-4 ${k.warna} bg-white p-4`}>
              <p className="text-xs font-semibold text-slate-600">{k.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{k.total}</p>
              <p className="text-[11px] text-slate-600">{k.terbit} terbit (Published)</p>
            </div>
          ))}
        </div>

        {/* ============================ UNIT ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <SectionHeader label="Unit" title="Manajemen Unit Kurikulum" onAdd={() => {
            setUnitForm(emptyUnitForm(nextUrutan(units.map((u) => u.urutan))));
            setOpenForm("units");
          }} />

          {openForm === "units" && (
            <form
              onSubmit={submitUnit}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              {unitForm.id !== null && (<p className="sm:col-span-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900">Sedang mengubah: {unitForm.nama}. Simpan untuk menerapkan, Batal untuk membuang perubahan.</p>)}
              <Field label="Nama unit *">
                <input required maxLength={120} value={unitForm.nama} onChange={(e) => setUnitForm({ ...unitForm, nama: e.target.value })} placeholder="mis. Komunikasi Sehari-hari" className={inputClass} />
              </Field>
              <Field label="Konteks *" hint="Kelompok komunikasi unit ini, mis. Daily, Peer, atau Public Speaking.">
                <input required maxLength={120} value={unitForm.konteks} onChange={(e) => setUnitForm({ ...unitForm, konteks: e.target.value })} placeholder="Daily Communication / Peer Communication / Public Speaking" className={inputClass} />
              </Field>
              <Field label="Urutan *" hint="Nomor urut tampil ke mahasiswa. Harus unik, tidak boleh sama dengan unit lain.">
                <input required type="number" min={1} max={100} step={1} value={unitForm.urutan} onChange={(e) => setUnitForm({ ...unitForm, urutan: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Status *" hint="Draft belum tampil ke mahasiswa, Published sudah terbit.">
                <StatusSelect value={unitForm.status} onChange={(v) => setUnitForm({ ...unitForm, status: v })} />
              </Field>
              <div className="sm:col-span-2">
                <FormButtons label="Unit" editing={unitForm.id !== null} busy={busy !== null} onCancel={() => { setUnitForm(emptyUnitForm(nextUrutan(units.map((u) => u.urutan)))); setOpenForm(null); }} />
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold">
                  <th className="py-2.5 px-3">Urutan</th>
                  <th className="py-2.5 px-3">Nama Unit</th>
                  <th className="py-2.5 px-3">Konteks</th>
                  <th className="py-2.5 px-3">Lesson</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 [&>tr]:transition [&>tr:hover]:bg-indigo-50/50">
                {filteredUnits.map((unit) => (
                  <tr key={unit.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">{unit.urutan}</td>
                    <td className="py-2.5 px-3 font-semibold">{unit.nama}</td>
                    <td className="py-2.5 px-3">{unit.konteks}</td>
                    <td className="py-2.5 px-3">{unit.lessons?.length ?? lessons.filter((l) => l.unitId === unit.id).length}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={unit.status} /></td>
                    <td className="py-2.5 px-3">
                      <RowActions nama={`unit ${unit.nama}`} busy={busy !== null} onDelete={() => {
                        const jumlahLesson = lessons.filter((l) => l.unitId === unit.id).length;
                        onDelete("units", unit.id, unit.nama, jumlahLesson > 0 ? `Unit ini masih punya ${jumlahLesson} lesson. Hapus atau pindahkan lesson-nya dulu, unit belum bisa dihapus selama lesson-nya masih ada.` : undefined);
                      }} onEdit={() => {
                        setUnitForm({ id: unit.id, nama: unit.nama, konteks: unit.konteks, urutan: String(unit.urutan), status: unit.status ?? "DRAFT" });
                        setOpenForm("units");
                      }} />
                    </td>
                  </tr>
                ))}
                {!isLoading && filteredUnits.length === 0 && (
                  <tr><td colSpan={6} className="py-4 px-3 text-slate-500">{sedangFilter ? "Tidak ada unit yang cocok dengan pencarian/filter." : <>Belum ada unit. Klik &quot;Tambah Unit&quot; untuk membuat yang pertama.</>}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ============================ LESSON ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <SectionHeader label="Lesson" title="Manajemen Lesson (ADM-3)" addDisabled={units.length === 0} onAdd={() => {
            const unitId = units[0]?.id ?? "";
            setLessonForm(
              emptyLessonForm(
                unitId,
                nextUrutan(lessons.filter((l) => l.unitId === unitId).map((l) => l.urutan))
              )
            );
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
              {lessonForm.id !== null && (<p className="sm:col-span-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900">Sedang mengubah: {lessonForm.judul}. Simpan untuk menerapkan, Batal untuk membuang perubahan.</p>)}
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
                <input required maxLength={120} value={lessonForm.judul} onChange={(e) => setLessonForm({ ...lessonForm, judul: e.target.value })} placeholder="mis. Mengurangi Kata Pengisi" className={inputClass} />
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
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold">
                  <th className="py-2.5 px-3">Judul Lesson</th>
                  <th className="py-2.5 px-3">Unit</th>
                  <th className="py-2.5 px-3">Urutan</th>
                  <th className="py-2.5 px-3">Target Aspek</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 [&>tr]:transition [&>tr:hover]:bg-indigo-50/50">
                {filteredLessons.map((lesson) => (
                  <tr key={lesson.id}>
                    <td className="py-2.5 px-3 font-semibold">{lesson.judul}</td>
                    <td className="py-2.5 px-3">{unitName(lesson.unitId)}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">{lesson.urutan}</td>
                    <td className="py-2.5 px-3">{aspectLabel(String(lesson.targetAspek))}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={lesson.status} /></td>
                    <td className="py-2.5 px-3">
                      <RowActions nama={`lesson ${lesson.judul}`} busy={busy !== null} onDelete={() => {
                        const materiLesson = materials.filter((m) => m.lessonId === lesson.id);
                        const jumlahSoal = quizQuestions.filter((q) => materiLesson.some((m) => m.id === q.materialId)).length;
                        onDelete("lessons", lesson.id, lesson.judul, materiLesson.length > 0 ? `Lesson ini masih punya ${materiLesson.length} materi${jumlahSoal > 0 ? ` dan ${jumlahSoal} soal kuis` : ""}. Hapus atau pindahkan materinya dulu, lesson belum bisa dihapus selama materinya masih ada.` : undefined);
                      }} onEdit={() => {
                        setLessonForm({ id: lesson.id, unitId: lesson.unitId, judul: lesson.judul, urutan: String(lesson.urutan), targetAspek: String(lesson.targetAspek), status: lesson.status ?? "DRAFT" });
                        setOpenForm("lessons");
                      }} />
                    </td>
                  </tr>
                ))}
                {!isLoading && filteredLessons.length === 0 && (
                  <tr><td colSpan={6} className="py-4 px-3 text-slate-500">{sedangFilter ? "Tidak ada lesson yang cocok dengan pencarian/filter." : "Belum ada lesson. Klik \"Tambah Lesson\" untuk membuat yang pertama."}</td></tr>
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
              {materialForm.id !== null && (<p className="sm:col-span-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900">Sedang mengubah: {materialForm.judul}. Simpan untuk menerapkan, Batal untuk membuang perubahan.</p>)}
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
                  maxLength={120}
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
                  maxLength={500}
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
                  maxLength={2048}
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
                    maxLength={20000}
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
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold">
                  <th className="py-2.5 px-3">Judul Materi</th>
                  <th className="py-2.5 px-3">Lesson</th>
                  <th className="py-2.5 px-3">Tipe</th>
                  <th className="py-2.5 px-3">XP</th>
                  <th className="py-2.5 px-3">Wajib</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 [&>tr]:transition [&>tr:hover]:bg-indigo-50/50">
                {filteredMaterials.map((material) => (
                  <tr key={material.id}>
                    <td className="py-2.5 px-3 font-semibold">{material.judul}</td>
                    <td className="py-2.5 px-3">{lessonTitle(material.lessonId)}</td>
                    <td className="py-2.5 px-3">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${material.tipe === "VIDEO" ? "bg-cyan-100 text-cyan-800" : material.tipe === "ARTIKEL" ? "bg-indigo-100 text-indigo-800" : "bg-purple-100 text-purple-800"}`}>
                        {MATERIAL_TYPE_OPTIONS.find((o) => o.value === material.tipe)?.label ?? material.tipe}
                      </span>
                      {material.tipe === "KUIS" && (() => {
                        const soalMateri = quizQuestions.filter((q) => q.materialId === material.id);
                        const soalTerbit = soalMateri.filter((q) => q.status === "PUBLISHED").length;
                        const kurang = material.status === "PUBLISHED" && soalTerbit < 3;
                        return (
                          <span className={`ml-1.5 rounded-full px-2 py-0.5 font-semibold ${kurang ? "bg-red-100 text-red-800" : "bg-purple-100 text-purple-800"}`}>
                            {soalMateri.length} soal, {soalTerbit} terbit{kurang ? " (kurang dari 3)" : ""}
                          </span>
                        );
                      })()}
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
                        nama={`materi ${material.judul}`}
                        busy={busy !== null}
                        onDelete={() => {
                          const jumlahSoal = quizQuestions.filter(
                            (q) => q.materialId === material.id
                          ).length;
                          onDelete(
                            "materials",
                            material.id,
                            material.judul,
                            jumlahSoal > 0
                              ? `${jumlahSoal} soal kuis di materi ini ikut terhapus.`
                              : undefined
                          );
                        }}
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
                {!isLoading && filteredMaterials.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-4 px-3 text-slate-500">
                      {sedangFilter ? "Tidak ada materi yang cocok dengan pencarian/filter." : "Belum ada materi. Klik \"Tambah Materi\" untuk membuat yang pertama."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>


        {/* ============================ SOAL KUIS ============================ */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
          <SectionHeader
            label="Soal kuis"
            title="Soal Kuis per Materi"
            addDisabled={quizMaterials.length === 0}
            onAdd={() => {
              setQuizForm(emptyQuizForm(quizMaterials[0]?.id ?? ""));
              setOpenQuizForm(true);
            }}
          />
          {quizMaterials.length === 0 && !isLoading && (
            <p className="text-xs text-slate-600">
              Belum ada materi bertipe Kuis. Buat materi Kuis dulu di bagian
              Materi, lalu soal bisa ditambahkan di sini.
            </p>
          )}
          <p className="text-xs text-slate-600">
            {quizQuestions.length} soal tercatat untuk {quizMaterials.length}{" "}
            materi kuis. Satu materi kuis idealnya berisi 3–5 soal.
          </p>

          {openQuizForm && (
            <form
              onSubmit={submitQuiz}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4"
            >
              {quizForm.id !== null && (<p className="sm:col-span-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900">Sedang mengubah: {quizForm.pertanyaan}. Simpan untuk menerapkan, Batal untuk membuang perubahan.</p>)}
              <Field label="Materi kuis *">
                <select
                  required
                  value={quizForm.materialId}
                  onChange={(e) =>
                    setQuizForm({ ...quizForm, materialId: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="" disabled>
                    Pilih materi kuis
                  </option>
                  {quizMaterials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.judul} ({lessonTitle(m.lessonId)})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Status *">
                <StatusSelect
                  value={quizForm.status}
                  onChange={(v) => setQuizForm({ ...quizForm, status: v })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Pertanyaan *">
                  <textarea
                    required
                    rows={2}
                    maxLength={500}
                    value={quizForm.pertanyaan}
                    onChange={(e) =>
                      setQuizForm({ ...quizForm, pertanyaan: e.target.value })
                    }
                    placeholder="mis. Apa yang sebaiknya dilakukan saat lupa materi di tengah presentasi?"
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2 space-y-2">
                <span className="text-xs font-semibold text-slate-800">
                  Opsi jawaban * (pilih satu sebagai jawaban benar)
                </span>
                {quizForm.opsi.map((opsi, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <input
                        type="radio"
                        name="jawaban-benar"
                        checked={quizForm.jawabanBenar === index}
                        onChange={() =>
                          setQuizForm({ ...quizForm, jawabanBenar: index })
                        }
                        className="h-4 w-4 accent-[#4F46E5]"
                      />
                      Benar
                    </label>
                    <input
                      required
                      maxLength={200}
                      value={opsi}
                      onChange={(e) => {
                        const next = [...quizForm.opsi];
                        next[index] = e.target.value;
                        setQuizForm({ ...quizForm, opsi: next });
                      }}
                      placeholder={`Opsi ${index + 1}`}
                      className={inputClass}
                    />
                    {quizForm.opsi.length > 2 && (
                      <button
                        type="button"
                        aria-label={`Hapus opsi ${index + 1}`}
                        onClick={() => {
                          const next = quizForm.opsi.filter((_, i) => i !== index);
                          setQuizForm({
                            ...quizForm,
                            opsi: next,
                            jawabanBenar: Math.min(
                              quizForm.jawabanBenar,
                              next.length - 1
                            ),
                          });
                        }}
                        className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                ))}
                {quizForm.opsi.length < 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      setQuizForm({ ...quizForm, opsi: [...quizForm.opsi, ""] })
                    }
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    Tambah opsi
                  </button>
                )}
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Penjelasan jawaban"
                  hint="Ditampilkan ke mahasiswa setelah kuis dinilai. Boleh dikosongkan."
                >
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={quizForm.penjelasan}
                    onChange={(e) =>
                      setQuizForm({ ...quizForm, penjelasan: e.target.value })
                    }
                    placeholder="Kenapa jawaban itu yang benar..."
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <FormButtons
                  label="Soal kuis"
                  editing={quizForm.id !== null}
                  busy={busy !== null}
                  onCancel={() => {
                    setQuizForm(emptyQuizForm(quizMaterials[0]?.id ?? ""));
                    setOpenQuizForm(false);
                  }}
                />
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold">
                  <th className="py-2.5 px-3">Pertanyaan</th>
                  <th className="py-2.5 px-3">Materi Kuis</th>
                  <th className="py-2.5 px-3">Jawaban Benar</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 [&>tr]:transition [&>tr:hover]:bg-indigo-50/50">
                {filteredQuiz.map((soal) => (
                  <tr key={soal.id}>
                    <td className="py-2.5 px-3 font-semibold">{soal.pertanyaan}</td>
                    <td className="py-2.5 px-3">
                      {materials.find((m) => m.id === soal.materialId)?.judul ??
                        "(materi tidak ditemukan)"}
                    </td>
                    <td className="py-2.5 px-3">
                      {soal.opsi?.[soal.jawabanBenar ?? 0] ?? "-"}
                      <span className="text-slate-500">
                        {" "}
                        (dari {soal.opsi?.length ?? 0} opsi)
                      </span>
                    </td>
                    <td className="py-2.5 px-3"><StatusBadge status={soal.status} /></td>
                    <td className="py-2.5 px-3">
                      <RowActions
                        nama={`soal ${soal.pertanyaan}`}
                        busy={busy !== null}
                        onDelete={() =>
                          onDelete(
                            "quiz-questions",
                            soal.id,
                            soal.pertanyaan,
                            "Soal ini hilang dari kuis mahasiswa."
                          )
                        }
                        onEdit={() => {
                          setQuizForm({
                            id: soal.id,
                            materialId: soal.materialId,
                            pertanyaan: soal.pertanyaan,
                            opsi:
                              soal.opsi && soal.opsi.length >= 2
                                ? [...soal.opsi]
                                : ["", ""],
                            jawabanBenar: soal.jawabanBenar ?? 0,
                            penjelasan: soal.penjelasan ?? "",
                            status: soal.status ?? "DRAFT",
                          });
                          setOpenQuizForm(true);
                        }}
                      />
                    </td>
                  </tr>
                ))}
                {!isLoading && filteredQuiz.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-4 px-3 text-slate-500">
                      {sedangFilter ? "Tidak ada soal kuis yang cocok dengan pencarian/filter." : <>Belum ada soal kuis. Klik &quot;Tambah Soal kuis&quot; untuk membuat yang pertama.</>}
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
