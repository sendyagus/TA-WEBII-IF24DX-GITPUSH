"use client";

import { ArrowRight, BookOpen, Check, Lock, Play, Sparkles } from "lucide-react";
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

  const totalCompleted = orderedLessons.filter((l) => l.completed).length;
  const totalPercent =
    orderedLessons.length > 0
      ? Math.round((totalCompleted / orderedLessons.length) * 100)
      : 0;
  const nextLesson =
    orderedLessons.find((l) => !l.completed && unlockedIds.has(l.id)) ??
    orderedLessons[0] ??
    null;

  const unitLessons = lessons
    .filter((l) => l.unitId === selectedUnitId)
    .sort((a, b) => a.urutan - b.urutan);
  const completedInUnit = unitLessons.filter((l) => l.completed).length;

  return (
    <div className="space-y-5">
      {/* Hero Banner Roadmap */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-6 text-white shadow-[0_14px_36px_rgba(79,70,229,0.28)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
              <Sparkles className="size-3.5 text-cyan-300" aria-hidden="true" />
              <span>Roadmap Pembelajaran</span>
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Roadmap Belajar Anda
            </h1>
            <p className="text-sm leading-relaxed text-indigo-100">
              Ikuti perjalanan belajar secara terstruktur ({units.length} Unit •{" "}
              {lessons.length} Lesson). Lesson dengan kuis memerlukan skor
              minimal 60% untuk membuka materi berikutnya.
            </p>
            {nextLesson ? (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onOpenLesson(nextLesson)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#4F46E5] shadow-md transition hover:bg-indigo-50 sm:text-sm"
                >
                  <Play className="size-4 fill-[#4F46E5]" aria-hidden="true" />
                  <span>Lanjutkan Belajar</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>

          <div className="hidden shrink-0 rounded-2xl border border-white/25 bg-white/15 px-4 py-3 text-right backdrop-blur-md lg:block">
            <p className="text-xs font-bold text-white">Belajar hari ini,</p>
            <p className="text-xs font-medium text-indigo-100">
              lebih percaya diri esok nanti!
            </p>
          </div>
        </div>
      </section>

      {/* Ringkasan Progres Belajar */}
      <div className="flex flex-col gap-4 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full border-4 border-[#4F46E5] bg-indigo-50 text-sm font-extrabold text-[#4F46E5] tabular-nums">
            {totalPercent}%
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#0F172A]">
              Progress Belajar Anda
            </p>
            <p className="text-xs text-slate-600">
              {totalCompleted} dari {orderedLessons.length} modul telah
              diselesaikan
            </p>
            <div className="mt-2 h-2 w-48 max-w-full overflow-hidden rounded-full bg-indigo-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] transition-all"
                style={{ width: `${totalPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-[#4F46E5]">
            <BookOpen className="size-3.5" aria-hidden="true" />
            <span>{units.length} Unit Kurikulum</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
            {lessons.length} Total Lesson
          </span>
        </div>
      </div>

      {/* Unit Selector Cards */}
      <div className="rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Pilih Unit Pembelajaran
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sortedUnits.map((unit) => {
            const lessonsInUnit = lessons.filter((l) => l.unitId === unit.id);
            const doneCount = lessonsInUnit.filter((l) => l.completed).length;
            const isUnitUnlocked = lessonsInUnit.some((l) =>
              unlockedIds.has(l.id)
            );
            const isSelected = selectedUnitId === unit.id;

            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => onSelectUnit(unit.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? "border-[#4F46E5] bg-indigo-50/70 shadow-sm ring-2 ring-[#4F46E5]/15"
                    : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`flex size-7 items-center justify-center rounded-lg text-xs font-extrabold ${
                        isSelected
                          ? "bg-[#4F46E5] text-white"
                          : "bg-indigo-100 text-[#4F46E5]"
                      }`}
                    >
                      {unit.urutan}
                    </span>
                    <span className="text-[11px] font-bold uppercase text-[#4F46E5]">
                      Unit {unit.urutan}
                    </span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      doneCount === lessonsInUnit.length &&
                      lessonsInUnit.length > 0
                        ? "bg-emerald-100 text-emerald-700"
                        : isUnitUnlocked
                          ? "bg-indigo-100 text-[#4F46E5]"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {!isUnitUnlocked && <Lock className="size-2.5" />}
                    <span>
                      {doneCount}/{lessonsInUnit.length} Selesai
                    </span>
                  </span>
                </div>
                <h4 className="mt-2.5 text-sm font-extrabold text-[#0F172A]">
                  {unit.konteks}
                </h4>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {unit.deskripsi}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lesson List */}
      <div className="space-y-3 rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(79,70,229,0.06)] sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h3 className="text-base font-extrabold text-[#0F172A]">
            Daftar Lesson ({unitLessons.length} Modul)
          </h3>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-[#4F46E5]">
            {completedInUnit}/{unitLessons.length} selesai
          </span>
        </div>

        <div className="space-y-3">
          {unitLessons.map((lesson) => {
            const isUnlocked = unlockedIds.has(lesson.id);

            return (
              <div
                key={lesson.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:gap-4 ${
                  isUnlocked
                    ? "border-slate-200 bg-white hover:border-indigo-300"
                    : "border-slate-200/80 bg-slate-50/80 opacity-80"
                }`}
              >
                <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      lesson.completed
                        ? "bg-emerald-100 text-emerald-700"
                        : isUnlocked
                          ? "bg-indigo-100 text-[#4F46E5]"
                          : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {lesson.completed ? (
                      <Check className="size-4.5" />
                    ) : !isUnlocked ? (
                      <Lock className="size-4" />
                    ) : (
                      lesson.urutan
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-[#0F172A]">
                        {lesson.judul}
                      </h4>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {lesson.targetAspek}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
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
                  className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    !isUnlocked
                      ? "cursor-not-allowed bg-slate-200 text-slate-500"
                      : lesson.completed
                        ? "bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100"
                        : "bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] text-white shadow-sm hover:brightness-105"
                  }`}
                >
                  {!isUnlocked ? (
                    <>
                      <Lock className="size-3.5" />
                      <span>Terkunci</span>
                    </>
                  ) : (
                    <>
                      <Play className="size-3.5" />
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