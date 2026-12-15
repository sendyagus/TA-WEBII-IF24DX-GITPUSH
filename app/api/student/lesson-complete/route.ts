import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function levelDariXp(totalXp: number): string {
  if (totalXp >= 800) return "Profesional";
  if (totalXp >= 200) return "Menengah";
  return "Pemula";
}

/**
 * POST /api/student/lesson-complete
 * Body: { lessonId: string, scoreKuis?: number }
 *
 * Menandai lesson selesai untuk pengguna yang sedang login dan memberikan
 * XP satu kali saja per lesson (dicek lewat XPLog sumberAktivitas "lesson"
 * dengan refId = lessonId), sehingga panggilan berulang bersifat idempoten.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        message: "Anda harus masuk terlebih dahulu.",
        data: null,
      },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Body permintaan bukan JSON yang valid.", data: null },
      { status: 400 }
    );
  }

  const { lessonId, scoreKuis } = (body ?? {}) as {
    lessonId?: unknown;
    scoreKuis?: unknown;
  };

  if (typeof lessonId !== "string" || lessonId.trim() === "") {
    return NextResponse.json(
      { success: false, message: "lessonId wajib diisi.", data: null },
      { status: 400 }
    );
  }

  if (
    scoreKuis !== undefined &&
    scoreKuis !== null &&
    (typeof scoreKuis !== "number" ||
      !Number.isInteger(scoreKuis) ||
      scoreKuis < 0 ||
      scoreKuis > 100)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "scoreKuis harus berupa bilangan bulat antara 0 dan 100.",
        data: null,
      },
      { status: 400 }
    );
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      unit: { select: { status: true } },
      // XP hanya dari materi yang diterbitkan.
      materials: {
        where: { status: "PUBLISHED" },
        select: { xpReward: true },
      },
    },
  });

  // Lesson/unit yang belum diterbitkan diperlakukan seperti tidak ada.
  if (
    !lesson ||
    lesson.status !== "PUBLISHED" ||
    lesson.unit.status !== "PUBLISHED"
  ) {
    return NextResponse.json(
      { success: false, message: "Lesson tidak ditemukan.", data: null },
      { status: 404 }
    );
  }

  const totalXpMateri = lesson.materials.reduce(
    (jumlah, materi) => jumlah + materi.xpReward,
    0
  );
  const xpLesson = totalXpMateri > 0 ? totalXpMateri : 10;

  try {
    const hasil = await prisma.$transaction(
      async (tx) => {
        const progressSebelumnya = await tx.userProgress.findUnique({
          where: { userId_lessonId: { userId: user.id, lessonId } },
        });

        const progress = await tx.userProgress.upsert({
          where: { userId_lessonId: { userId: user.id, lessonId } },
          create: {
            userId: user.id,
            lessonId,
            status: "completed",
            scoreKuis: typeof scoreKuis === "number" ? scoreKuis : null,
            completedAt: new Date(),
          },
          update: {
            status: "completed",
            completedAt: progressSebelumnya?.completedAt ?? new Date(),
            ...(typeof scoreKuis === "number" ? { scoreKuis } : {}),
          },
        });

        const xpSudahDiberikan = await tx.xPLog.findFirst({
          where: {
            userId: user.id,
            sumberAktivitas: "lesson",
            refId: lessonId,
          },
        });

        const statsSebelumnya = await tx.userStats.findUnique({
          where: { userId: user.id },
        });

        if (xpSudahDiberikan) {
          return {
            progress,
            xpDiberikan: 0,
            totalXp: statsSebelumnya?.totalXp ?? 0,
            level: statsSebelumnya?.level ?? levelDariXp(0),
            sudahSelesaiSebelumnya: true,
          };
        }

        await tx.xPLog.create({
          data: {
            userId: user.id,
            sumberAktivitas: "lesson",
            refId: lessonId,
            jumlahXp: xpLesson,
          },
        });

        const totalXp = (statsSebelumnya?.totalXp ?? 0) + xpLesson;
        const level = levelDariXp(totalXp);

        await tx.userStats.upsert({
          where: { userId: user.id },
          create: { userId: user.id, totalXp, level },
          update: { totalXp, level },
        });

        return {
          progress,
          xpDiberikan: xpLesson,
          totalXp,
          level,
          sudahSelesaiSebelumnya: false,
        };
      },
      { isolationLevel: "Serializable" }
    );

    const data = {
      lessonId,
      status: hasil.progress.status,
      completedAt: hasil.progress.completedAt,
      scoreKuis: hasil.progress.scoreKuis,
      xpDiberikan: hasil.xpDiberikan,
      totalXp: hasil.totalXp,
      level: hasil.level,
      sudahSelesaiSebelumnya: hasil.sudahSelesaiSebelumnya,
    };

    return NextResponse.json(
      {
        success: true,
        message: hasil.sudahSelesaiSebelumnya
          ? "Lesson ini sudah pernah diselesaikan, XP tidak ditambah lagi."
          : `Lesson selesai. Anda mendapatkan ${hasil.xpDiberikan} XP.`,
        xpDiberikan: hasil.xpDiberikan,
        totalXp: hasil.totalXp,
        data,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Gagal menandai lesson selesai:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal menandai lesson selesai. Silakan coba lagi.",
        data: null,
      },
      { status: 500 }
    );
  }
}
