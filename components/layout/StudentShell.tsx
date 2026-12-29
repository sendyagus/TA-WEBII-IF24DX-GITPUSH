"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { StudentSidebar } from "@/components/layout/StudentSidebar";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { useCommunicationTest } from "@/components/practice/useCommunicationTest";

type PracticeContextValue = ReturnType<typeof useCommunicationTest>;

const PracticeContext = createContext<PracticeContextValue | null>(null);

export function StudentShell({ children }: { children: ReactNode }) {
  const { user, setUser, lessons, showToast } = useTampilApp();

  const testFlow = useCommunicationTest({
    user,
    setUser,
    onShowToast: showToast,
  });

  const completedLessonsCount = lessons.filter((l) => l.completed).length;

  return (
    <PracticeContext.Provider value={testFlow}>
      <div className="flex-1 flex flex-col lg:flex-row w-full p-4 sm:p-5 gap-4 lg:gap-6">
        <StudentSidebar
          user={user}
          completedLessonsCount={completedLessonsCount}
          totalLessonsCount={lessons.length}
        />
        <main className="flex-1 min-w-0 w-full space-y-6">{children}</main>
      </div>
    </PracticeContext.Provider>
  );
}

export function usePracticeFlow(): PracticeContextValue {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error("usePracticeFlow harus digunakan di dalam StudentShell.");
  }
  return ctx;
}