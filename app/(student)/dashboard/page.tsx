"use client";

import { useRouter } from "next/navigation";
import { HomeTab } from "@/components/student/HomeTab";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { usePracticeFlow } from "@/components/layout/StudentShell";

export default function DashboardPage() {
  const router = useRouter();
  const { user, testSessions, caseStudies } = useTampilApp();
  const { setSelectedCaseId, setTestStep } = usePracticeFlow();

  // Kasus tantangan: kasus published pertama dari data sebenarnya
  // (/api/student/data hanya mengirim kasus PUBLISHED).
  const challengeCase =
    caseStudies.find(
      (caseStudy) => !caseStudy.status || caseStudy.status === "PUBLISHED"
    ) ?? null;

  return (
    <HomeTab
      user={user}
      testSessions={testSessions}
      challengeCase={challengeCase}
      onStartChallenge={() => {
        if (!challengeCase) return;
        setSelectedCaseId(challengeCase.id);
        setTestStep(2);
        router.push("/latihan");
      }}
    />
  );
}
