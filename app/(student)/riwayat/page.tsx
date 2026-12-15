"use client";

import { useRouter } from "next/navigation";
import { usePracticeFlow } from "@/components/layout/StudentShell";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { ProgressTab } from "@/components/student/ProgressTab";

export default function RiwayatPage() {
  const router = useRouter();
  const { testSessions } = useTampilApp();
  const { setTestStep } = usePracticeFlow();

  return (
    <ProgressTab
      testSessions={testSessions}
      onStartNewCaseTest={() => {
        // Ke langkah pemilihan kasus; kasus dipilih dari data sebenarnya,
        // bukan id hardcoded.
        setTestStep(1);
        router.push("/latihan");
      }}
    />
  );
}
