import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { StudentShell } from "@/components/layout/StudentShell";
import { getSessionUser } from "@/lib/auth";

async function AuthenticatedStudentShell({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  return <StudentShell>{children}</StudentShell>;
}

export default function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AuthenticatedStudentShell>{children}</AuthenticatedStudentShell>
    </Suspense>
  );
}
