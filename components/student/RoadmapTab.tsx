"use client";

import { Check, Lock, Play } from "lucide-react";
import type { Lesson, Unit } from "@/types";
import { xpRewardLesson } from "@/lib/communication-helpers";

const LABEL_TIPE_MATERI: Record<string, string> = {
  VIDEO: "Video",
  ARTIKEL: "Artikel",
  KUIS: "Kuis",
};

function labelMateriLesson(lesson: Lesson): string {
  const tipe = [...new Set((lesson.materials ?? []).map((m) => m.tipe))];
  return tipe.map((t) => LABEL_TIPE_MATERI[t] ?? t).join(" + ");
}

interface RoadmapTabProps {
  units: Unit[];
  lessons: Lesson[];
  selectedUnitId: string;
  onSelectUnit: (unitId: string) => void;
  onOpenLesson: (lesson: Lesson) => void;
}

export function RoadmapTab({
  units,
  lessons,
  selectedUnitId,
  onSelectUnit,
  onOpenLesson,
}: RoadmapTabProps) {
  // Urutkan seluruh lesson berdasarkan urutan unit lalu urutan lesson
  // untuk menentukan aturan sequential unlock (buka berurutan).
  const sortedUnits = [...units].sort((a, b) => a.urutan - b.urutan);
  const orderedLessons = sortedUnits.flatMap((unit) =>
    lessons
      .filter((l) => l.unitId === unit.id)
      .sort((a, b) => a.urutan - b.urutan)
  );

  // Sebuah lesson terbuka jika sudah selesai atau seluruh lesson
  // sebelumnya dalam urutan kurikulum telah selesai.
  const unlockedIds = new Set<string>();
  let allPreviousCompleted = true;
  for (const lesson of orderedLessons) {
    if (lesson.completed || allPreviousCompleted) {
      unlockedIds.add(lesson.id);
    }
    if (!lesson.completed) {
      allPreviousCompleted = false;
    }
  }

  const unitLessons = lessons
    .filter((l) => l.unitId === selectedUnitId)
    .sort((a, b) => a.urutan - b.urutan);
  const completedInUnit = unitLessons.filter((l) => l.completed).length;

  return (
    <div className="space-y-6">
      <div className="card-tampil p-5 sm:p-6 space-y-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Struktur Kurikulum Microlearning (PRD Bagian 8 &amp; 11)
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            Roadmap Belajar Terstruktur ({units.length} Unit • {lessons.length}{" "}
            Lesson)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Selesaikan setiap lesson secara berurutan. Lesson dengan kuis
            memerlukan skor minimal 60% untuk membuka materi berikutnya.
          </p>
        </div>

        {/* Unit Selector Tabs */}
        <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {sortedUnits.map((unit) => {
            const lessonsInUnit = lessons.filter((l) => l.unitId === unit.id);
            const doneCount = lessonsInUnit.filter((l) => l.completed).length;
            const isUnitUnlocked = lessonsInUnit.some((l) =>
              unlockedIds.has(l.id)
            );

            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => onSelectUnit(unit.id)}
                className={`p-4 rounded-2xl text-left border transition ${
                  selectedUnitId === unit.id
                    ? "bg-indigo-50 border-indigo-400 shadow-sm"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-indigo-600 uppercase">
                    Unit {unit.urutan}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                      doneCount === lessonsInUnit.length &&
                      lessonsInUnit.length > 0
                        ? "bg-emerald-100 text-emerald-700"
                        : isUnitUnlocked
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {!isUnitUnlocked && <Lock className="w-2.5 h-2.5" />}
                    <span>
                      {doneCount}/{lessonsInUnit.length} Selesai
                    </span>
                  </span>
                </div>
                <h4 className="font-bold text-sm text-slate-900 mt-1.5">
                  {unit.konteks}
                </h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {unit.deskripsi}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lesson List */}
      <div className="card-tampil p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <h3 className="font-bold text-base text-slate-900">
            Daftar Lesson ({unitLessons.length} Modul)
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            {completedInUnit}/{unitLessons.length} selesai
          </span>
        </div>

        <div className="space-y-3">
          {unitLessons.map((lesson) => {
            const isUnlocked = unlockedIds.has(lesson.id);

            return (
              <div
                key={lesson.id}
                className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${
                  isUnlocked
                    ? "bg-white border-slate-200 hover:border-indigo-300"
                    : "bg-slate-50/80 border-slate-200/80 opacity-80"
                }`}
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                      lesson.completed
                        ? "bg-emerald-100 text-emerald-700"
                        : isUnlocked
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {lesson.completed ? (
                      <Check className="w-5 h-5" />
                    ) : !isUnlocked ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      lesson.urutan
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900">
                        {lesson.judul}
                      </h4>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {lesson.targetAspek}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lesson.completed
                        ? `Selesai${
                            typeof lesson.quizScore === "number"
                              ? ` (Kuis ${lesson.quizScore}%)`
                              : ""
                          }`
                        : !isUnlocked
                          ? "Terkunci — selesaikan lesson sebelumnya terlebih dahulu"
                          : `${
                              typeof lesson.quizScore === "number"
                                ? `Percobaan terakhir: ${lesson.quizScore}% (belum lulus ≥60%)`
                                : "Belum selesai"
                            }${
                              labelMateriLesson(lesson)
                                ? ` • ${labelMateriLesson(lesson)}`
                                : ""
                            } • +${xpRewardLesson(lesson)} XP`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => onOpenLesson(lesson)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${
                    !isUnlocked
                      ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                      : lesson.completed
                        ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        : "btn-primary-tampil"
                  }`}
                >
                  {!isUnlocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Terkunci</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {lesson.completed ? "Buka Kembali" : "Pelajari"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}