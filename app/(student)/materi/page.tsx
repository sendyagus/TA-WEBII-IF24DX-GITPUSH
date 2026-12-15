"use client";

import { useState } from "react";
import type { Lesson, LessonSubTab } from "@/types";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { RoadmapTab } from "@/components/student/RoadmapTab";
import { LessonModal } from "@/components/student/LessonModal";

export default function MateriPage() {
  const { units, lessons } = useTampilApp();

  // Null berarti belum dipilih pengguna: unit terpilih adalah unit pertama
  // dari data server, bukan ID hardcoded.
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [lessonSubTab, setLessonSubTab] = useState<LessonSubTab>("video");

  const effectiveUnitId =
    units.find((unit) => unit.id === selectedUnitId)?.id ??
    units[0]?.id ??
    "";
  // Ambil lesson aktif dari data terbaru agar status selesai/skor kuis
  // ikut terbarui setelah refreshStudentData.
  const activeLesson =
    lessons.find((lesson) => lesson.id === activeLessonId) ?? null;
  const activeUnitUrutan = units.find(
    (unit) => unit.id === activeLesson?.unitId
  )?.urutan;

  const handleOpenLesson = (lesson: Lesson) => {
    setActiveLessonId(lesson.id);
    setLessonSubTab("video");
  };

  return (
    <>
      <RoadmapTab
        units={units}
        lessons={lessons}
        selectedUnitId={effectiveUnitId}
        onSelectUnit={setSelectedUnitId}
        onOpenLesson={handleOpenLesson}
      />
      <LessonModal
        key={activeLesson?.id ?? "tertutup"}
        lesson={activeLesson}
        unitUrutan={activeUnitUrutan}
        subTab={lessonSubTab}
        onClose={() => setActiveLessonId(null)}
        onChangeSubTab={setLessonSubTab}
      />
    </>
  );
}
