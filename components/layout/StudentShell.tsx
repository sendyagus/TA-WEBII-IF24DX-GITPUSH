"use client";

import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { StudentSidebar } from "@/components/layout/StudentSidebar";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { useCommunicationTest } from "@/components/practice/useCommunicationTest";

type PracticeContextValue = ReturnType<typeof useCommunicationTest>;

const PracticeContext = createContext<PracticeContextValue | null>(null);

export function StudentShell({ children }: { children: ReactNode }) {
  const { user, setUser, lessons, showToast } = useTampilApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const testFlow = useCommunicationTest({
    user,
    setUser,
    onShowToast: showToast,
  });

  const completedLessonsCount = lessons.filter((l) => l.completed).length;

  return (
    <PracticeContext.Provider value={testFlow}>
      <div className="flex-1 flex flex-col lg:flex-row w-full p-4 sm:p-5 gap-4 lg:gap-6">
        <div className="flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-expanded={sidebarOpen}
            aria-controls="student-sidebar-panel"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-indigo-300 hover:text-indigo-700"
          >
            {sidebarOpen ? (
              <X className="size-4.5" aria-hidden="true" />
            ) : (
              <Menu className="size-4.5" aria-hidden="true" />
            )}
            <span>{sidebarOpen ? "Tutup Menu" : "Menu Navigasi"}</span>
          </button>
        </div>

        <div
          id="student-sidebar-panel"
          className={sidebarOpen ? "block lg:block" : "hidden lg:block"}
        >
          <StudentSidebar
            user={user}
            completedLessonsCount={completedLessonsCount}
            totalLessonsCount={lessons.length}
          />
        </div>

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
