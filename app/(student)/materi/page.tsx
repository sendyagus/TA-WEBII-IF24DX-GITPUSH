"use client";

import { useState } from "react";
import type { Lesson, LessonSubTab } from "@/types";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { RoadmapTab } from "@/components/student/RoadmapTab";
import { LessonModal } from "@/components/student/LessonModal";
import {
  DashboardErrorState,
  DashboardLoadingSkeleton,
} from "@/components/student/DashboardStates";

export default function MateriPage() {
  const {
    units,
    lessons,
    isLoadingStudent,
    studentError,
    refreshStudentData,
    showToast,
  } = useTampilApp();

  // Null berarti belum dipilih pengguna: unit terpilih adalah unit pertama
  // dari data server, bukan ID hardcoded.
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [lessonSubTab, setLessonSubTab] = useState<LessonSubTab>("video");

  if (isLoadingStudent && units.length === 0) {
    return <DashboardLoadingSkeleton />;
  }

  if (studentError && units.length === 0) {
    return (
      <DashboardErrorState
        message={studentError}
        onRetry={() => void refreshStudentData()}
        isRetrying={isLoadingStudent}
      />
    );
  }

  const sortedUnits = [...units].sort((a, b) => a.urutan - b.urutan);
  const orderedLessons = sortedUnits.flatMap((unit) =>
    lessons
      .filter((l) => l.unitId === unit.id)
      .sort((a, b) => a.urutan - b.urutan)
  );

  const unlockedIds = new Set<string>();
  let allPreviousCompleted = true;
  for (const item of orderedLessons) {
    if (item.completed || allPreviousCompleted) {
      unlockedIds.add(item.id);
    }
    if (!item.completed) {
      allPreviousCompleted = false;
    }
  }

  const effectiveUnitId =
    sortedUnits.find((unit) => unit.id === selectedUnitId)?.id ??
    sortedUnits[0]?.id ??
    "";
  // Ambil lesson aktif dari data terbaru agar status selesai/skor kuis
  // ikut terbarui setelah refreshStudentData.
  const activeLesson =
    lessons.find((lesson) => lesson.id === activeLessonId) ?? null;
  const activeUnitUrutan = units.find(
    (unit) => unit.id === activeLesson?.unitId
  )?.urutan;

  const handleOpenLesson = (lesson: Lesson) => {
    if (!unlockedIds.has(lesson.id)) {
      showToast("Selesaikan lesson sebelumnya terlebih dahulu.");
      return;
    }
    setActiveLessonId(lesson.id);
    setLessonSubTab("video");
  };

  return (
    <>
      <RoadmapTab
        units={sortedUnits}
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