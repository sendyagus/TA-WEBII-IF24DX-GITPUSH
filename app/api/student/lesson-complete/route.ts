import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function levelDariXp(totalXp: number): string {
  if (totalXp >= 800) return "Profesional";
  if (totalXp >= 200) return "Menengah";
  return "Pemula";
}

const SKOR_LULUS_KUIS = 60;

interface JawabanKuis {
  questionId: string;
  jawaban: number;
}

/**
 * POST /api/student/lesson-complete
 * Body: { lessonId: string, quizAnswers?: [{ questionId, jawaban }] }
 *
 * Menandai lesson selesai untuk pengguna yang sedang login dan memberikan
 * XP satu kali saja per lesson (dicek lewat XPLog sumberAktivitas "lesson"
 * dengan refId = lessonId), sehingga panggilan berulang bersifat idempoten.
 *
 * Aturan berurutan (sequential unlock):
 * Lesson hanya dapat diselesaikan bila seluruh lesson sebelumnya (berdasarkan
 * urutan Unit lalu urutan Lesson yang berstatus PUBLISHED) telah selesai.
 *
 * Bila lesson memiliki kuis (soal PUBLISHED pada materi KUIS yang
 * PUBLISHED), jawaban dinilai di server dari jawabanBenar di database;
 * skor kiriman klien diabaikan. Lesson hanya ditandai selesai (dan XP
 * diberikan) bila skor >= 60. Skor percobaan yang belum lulus tetap
 * disimpan di UserProgress agar persisten, tanpa menandai selesai.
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
      {
        success: false,
        message: "Body permintaan bukan JSON yang valid.",
        data: null,
      },
      { status: 400 }
    );
  }

  const { lessonId, quizAnswers } = (body ?? {}) as {
    lessonId?: unknown;
    quizAnswers?: unknown;
  };

  if (typeof lessonId !== "string" || lessonId.trim() === "") {
    return NextResponse.json(
      { success: false, message: "lessonId wajib diisi.", data: null },
      { status: 400 }
    );
  }

  // quizAnswers opsional (lesson tanpa kuis), tetapi bila dikirim bentuknya
  // harus persis [{ questionId: string, jawaban: bilangan bulat >= 0 }].
  let jawabanKuis: JawabanKuis[] | null = null;
  if (quizAnswers !== undefined && quizAnswers !== null) {
    if (!Array.isArray(quizAnswers)) {
      return NextResponse.json(
        {
          success: false,
          message: "quizAnswers harus berupa array jawaban kuis.",
          data: null,
        },
        { status: 400 }
      );
    }
    jawabanKuis = [];
    const questionIdTerlihat = new Set<string>();
    for (const item of quizAnswers) {
      const { questionId, jawaban } = (item ?? {}) as {
        questionId?: unknown;
        jawaban?: unknown;
      };
      if (
        typeof questionId !== "string" ||
        questionId.trim() === "" ||
        typeof jawaban !== "number" ||
        !Number.isInteger(jawaban) ||
        jawaban < 0 ||
        questionIdTerlihat.has(questionId)
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Setiap jawaban kuis harus berisi questionId dan jawaban (indeks opsi) yang valid, tanpa duplikat.",
            data: null,
          },
          { status: 400 }
        );
      }
      questionIdTerlihat.add(questionId);
      jawabanKuis.push({ questionId, jawaban });
    }
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      unit: { select: { id: true, urutan: true, status: true } },
      materials: {
        where: { status: "PUBLISHED" },
        select: {
          tipe: true,
          xpReward: true,
          quizQuestions: {
            where: { status: "PUBLISHED" },
            select: { id: true, opsi: true, jawabanBenar: true },
          },
        },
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

  // Validasi urutan beruntun (sequential unlock):
  // Pastikan seluruh lesson PUBLISHED sebelum lesson ini sudah completed.
  const daftarUnitPublished = await prisma.unit.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ urutan: "asc" }, { id: "asc" }],
    select: {
      id: true,
      lessons: {
        where: { status: "PUBLISHED" },
        orderBy: [{ urutan: "asc" }, { id: "asc" }],
        select: { id: true },
      },
    },
  });

  const urutanSemuaLesson = daftarUnitPublished.flatMap((u) =>
    u.lessons.map((l) => l.id)
  );
  const indeksTarget = urutanSemuaLesson.indexOf(lesson.id);

  if (indeksTarget > 0) {
    const idLessonPrasyarat = urutanSemuaLesson.slice(0, indeksTarget);
    const jumlahPrasyaratSelesai = await prisma.userProgress.count({
      where: {
        userId: user.id,
        lessonId: { in: idLessonPrasyarat },
        status: "completed",
      },
    });

    if (jumlahPrasyaratSelesai < idLessonPrasyarat.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Lesson ini masih terkunci. Selesaikan lesson sebelumnya secara berurutan terlebih dahulu.",
          data: null,
        },
        { status: 403 }
      );
    }
  }

  const soalKuis = lesson.materials
    .filter((materi) => materi.tipe === "KUIS")
    .flatMap((materi) => materi.quizQuestions);
  const punyaKuis = soalKuis.length > 0;

  // Nilai jawaban di server. Jawaban untuk soal di luar lesson ini atau
  // indeks opsi di luar rentang ditolak.
  let jumlahBenar: number | null = null;
  let scoreKuis: number | null = null;
  let jawabanLengkap = false;
  if (punyaKuis && jawabanKuis !== null) {
    const soalById = new Map(soalKuis.map((soal) => [soal.id, soal]));
    let benar = 0;
    for (const jawaban of jawabanKuis) {
      const soal = soalById.get(jawaban.questionId);
      const jumlahOpsi =
        soal && Array.isArray(soal.opsi) ? soal.opsi.length : 0;
      if (!soal || (jumlahOpsi > 0 && jawaban.jawaban >= jumlahOpsi)) {
        return NextResponse.json(
          {
            success: false,
            message: "Jawaban kuis tidak sesuai dengan soal pada lesson ini.",
            data: null,
          },
          { status: 400 }
        );
      }
      if (jawaban.jawaban === soal.jawabanBenar) benar += 1;
    }
    jawabanLengkap = jawabanKuis.length === soalKuis.length;
    if (jawabanLengkap) {
      jumlahBenar = benar;
      scoreKuis = Math.round((benar / soalKuis.length) * 100);
    }
  }
  const lulusKuis = scoreKuis === null ? null : scoreKuis >= SKOR_LULUS_KUIS;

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
        const sudahSelesaiSebelumnya =
          progressSebelumnya?.status === "completed";

        // Lesson berkuis yang belum pernah selesai hanya boleh ditandai
        // selesai lewat jawaban lengkap dengan skor lulus.
        if (punyaKuis && !sudahSelesaiSebelumnya && !jawabanLengkap) {
          return { jenis: "jawaban-belum-lengkap" as const };
        }

        // Belum lulus: simpan skor percobaan ini, jangan tandai selesai
        // dan jangan beri XP, agar pengguna bisa mencoba lagi.
        if (
          punyaKuis &&
          !sudahSelesaiSebelumnya &&
          scoreKuis !== null &&
          scoreKuis < SKOR_LULUS_KUIS
        ) {
          const progress = await tx.userProgress.upsert({
            where: { userId_lessonId: { userId: user.id, lessonId } },
            create: {
              userId: user.id,
              lessonId,
              status: "unlocked",
              scoreKuis,
            },
            update: { scoreKuis },
          });
          const stats = await tx.userStats.findUnique({
            where: { userId: user.id },
          });
          return {
            jenis: "belum-lulus" as const,
            progress,
            xpDiberikan: 0,
            totalXp: stats?.totalXp ?? 0,
            level: stats?.level ?? levelDariXp(0),
          };
        }

        const progress =
          sudahSelesaiSebelumnya && progressSebelumnya
            ? progressSebelumnya
            : await tx.userProgress.upsert({
                where: { userId_lessonId: { userId: user.id, lessonId } },
                create: {
                  userId: user.id,
                  lessonId,
                  status: "completed",
                  scoreKuis: punyaKuis ? scoreKuis : null,
                  completedAt: new Date(),
                },
                update: {
                  status: "completed",
                  completedAt: progressSebelumnya?.completedAt ?? new Date(),
                  ...(punyaKuis ? { scoreKuis } : {}),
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
            jenis: "selesai" as const,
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
          jenis: "selesai" as const,
          progress,
          xpDiberikan: xpLesson,
          totalXp,
          level,
          sudahSelesaiSebelumnya: false,
        };
      },
      { isolationLevel: "Serializable" }
    );

    if (hasil.jenis === "jawaban-belum-lengkap") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Jawab semua soal kuis terlebih dahulu. Lesson ini hanya dapat ditandai selesai dengan skor kuis minimal 60%.",
          data: null,
        },
        { status: 400 }
      );
    }

    const data = {
      lessonId,
      status: hasil.progress.status,
      completedAt: hasil.progress.completedAt,
      scoreKuis: scoreKuis ?? hasil.progress.scoreKuis,
      lulus: punyaKuis ? lulusKuis : null,
      jumlahBenar,
      totalSoal: punyaKuis ? soalKuis.length : 0,
      xpDiberikan: hasil.xpDiberikan,
      totalXp: hasil.totalXp,
      level: hasil.level,
      sudahSelesaiSebelumnya:
        hasil.jenis === "selesai" ? hasil.sudahSelesaiSebelumnya : false,
    };

    const message =
      hasil.jenis === "belum-lulus"
        ? `Skor kuis Anda ${scoreKuis}%. Syarat lulus minimal ${SKOR_LULUS_KUIS}%, silakan coba lagi.`
        : data.sudahSelesaiSebelumnya
          ? "Lesson ini sudah pernah diselesaikan, XP tidak ditambah lagi."
          : `Lesson selesai. Anda mendapatkan ${hasil.xpDiberikan} XP.`;

    return NextResponse.json(
      {
        success: true,
        message,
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