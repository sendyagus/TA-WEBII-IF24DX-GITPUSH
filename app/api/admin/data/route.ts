import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import type { CaseStudy, RecentSessionItem } from "@/types";
import { normalizeAiFeedback, normalizeKeyPoints } from "@/lib/api-normalizers";

// GET /api/admin/data
// Wajib sesi admin aktif. Tidak ada jalur mock/fallback:
// bila database gagal, responsnya 500 yang jujur.
export async function GET(req: NextRequest) {
  const requestPath = req.nextUrl.pathname;
  const requestId = req.headers.get("x-request-id") ?? undefined;

  const admin = await getSessionAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Sesi admin tidak ditemukan atau sudah berakhir. Silakan masuk kembali.",
        data: null,
      },
      { status: 401 }
    );
  }

  try {
    const [
      totalUsers,
      totalSessions,
      totalUnits,
      totalLessons,
      totalMaterials,
      totalCases,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.testSession.count(),
      prisma.unit.count(),
      prisma.lesson.count(),
      prisma.learningMaterial.count(),
      prisma.caseStudy.count(),
    ]);

    // Unit beserta lesson & materinya (struktur bertingkat untuk overview).
    const units = await prisma.unit.findMany({
      orderBy: { urutan: "asc" },
      include: {
        lessons: {
          orderBy: { urutan: "asc" },
          include: {
            materials: { orderBy: { createdAt: "asc" } },
          },
        },
      },
    });

    // Daftar datar lesson & materi lengkap dengan id + field yang bisa diedit,
    // agar dashboard bisa melakukan CRUD tanpa menggali struktur bertingkat.
    const lessons = await prisma.lesson.findMany({
      orderBy: [{ unitId: "asc" }, { urutan: "asc" }],
    });

    const materials = await prisma.learningMaterial.findMany({
      orderBy: [{ lessonId: "asc" }, { createdAt: "asc" }],
    });

    const quizQuestions = await prisma.quizQuestion.findMany({
      orderBy: [{ materialId: "asc" }, { id: "asc" }],
    });

    const rawCaseStudies = await prisma.caseStudy.findMany({
      orderBy: { createdAt: "desc" },
    });

    const caseStudies: CaseStudy[] = rawCaseStudies.map((cs) => ({
      ...cs,
      keyPoints: normalizeKeyPoints(cs.keyPoints),
    }));

    const rawRecentSessions = await prisma.testSession.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { nama: true, email: true } },
        caseStudy: { select: { judul: true } },
        result: true,
      },
    });

    const recentSessions: RecentSessionItem[] = rawRecentSessions.map(
      (session) => ({
        id: session.id,
        createdAt: session.createdAt,
        user: session.user,
        caseStudy: session.caseStudy,
        result: session.result
          ? {
              ...session.result,
              aiFeedback: normalizeAiFeedback(session.result.aiFeedback),
            }
          : null,
      })
    );

    return NextResponse.json(
      {
        success: true,
        message: "Data admin berhasil dimuat.",
        data: {
          admin: {
            id: admin.id,
            nama: admin.nama,
            email: admin.email,
            role: admin.role,
          },
          stats: {
            totalUsers,
            totalSessions,
            totalUnits,
            totalLessons,
            totalMaterials,
            totalCases,
          },
          units,
          lessons,
          materials,
          quizQuestions,
          caseStudies,
          recentSessions,
        },
        meta: {
          isFallback: false,
          path: requestPath,
          ...(requestId ? { requestId } : {}),
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Admin DB query failed:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          "Gagal memuat data admin dari database. Periksa koneksi database lalu coba lagi.",
        data: null,
      },
      { status: 500 }
    );
  }
}
