"use client";

import { Check, Play } from "lucide-react";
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
  const unitLessons = lessons.filter((l) => l.unitId === selectedUnitId);

  return (
    <div className="space-y-6">
      <div className="card-tampil p-6 space-y-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Struktur Kurikulum Microlearning (PRD Bagian 8 &amp; 11)
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            Roadmap Belajar Terstruktur ({units.length} Unit • {lessons.length}{" "}
            Lesson)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Setiap lesson berisi materi video, artikel, dan/atau kuis
            pemahaman (syarat kelulusan kuis ≥60%).
          </p>
        </div>

        {/* Unit Selector Tabs */}
        <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {units.map((unit) => (
            <button
              key={unit.id}
              onClick={() => onSelectUnit(unit.id)}
              className={`p-4 rounded-2xl text-left border transition ${
                selectedUnitId === unit.id
                  ? "bg-indigo-50 border-indigo-400 shadow-sm"
                  : "bg-white border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span className="text-[11px] font-bold text-indigo-600 uppercase">
                Unit {unit.urutan}
              </span>
              <h4 className="font-bold text-sm text-slate-900 mt-1">
                {unit.konteks}
              </h4>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {unit.deskripsi}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Lesson List */}
      <div className="card-tampil p-6 space-y-3">
        <h3 className="font-bold text-base text-slate-900 pb-2 border-b border-slate-200">
          Daftar Lesson ({unitLessons.length} Modul)
        </h3>

        <div className="space-y-3">
          {unitLessons.map((lesson) => (
            <div
              key={lesson.id}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 transition flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                    lesson.completed
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {lesson.completed ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    lesson.urutan
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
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
                      : `Belum selesai${
                          labelMateriLesson(lesson)
                            ? ` • ${labelMateriLesson(lesson)}`
                            : ""
                        } • +${xpRewardLesson(lesson)} XP`}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onOpenLesson(lesson)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  lesson.completed
                    ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    : "btn-primary-tampil"
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>{lesson.completed ? "Buka Kembali" : "Pelajari"}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
