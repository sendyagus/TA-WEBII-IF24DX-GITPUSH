import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type {
  CaseStudy,
  PublicUser,
  StudentApiResponse,
  TestSession,
  Unit,
} from "@/types";
import {
  normalizeAiFeedback,
  normalizeCakupanKeyPoints,
  normalizeKeyPoints,
  normalizeStringArray,
} from "@/lib/api-normalizers";
import { getSessionUser } from "@/lib/auth";
import { ambilAtauBuatKuotaHarian, periodeKuotaSekarang } from "@/lib/quota";

export async function GET(req: NextRequest) {
  const requestPath = req.nextUrl.pathname;
  const requestId = req.headers.get("x-request-id") ?? undefined;

  let sessionUser: Awaited<ReturnType<typeof getSessionUser>>;
  try {
    sessionUser = await getSessionUser();
  } catch (error: unknown) {
    console.error("Student session lookup failed:", error);
    const errorResponse: StudentApiResponse = {
      success: false,
      message: "Gagal mengambil data mahasiswa dari database.",
      data: null,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }

  if (!sessionUser) {
    const unauthorizedResponse: StudentApiResponse = {
      success: false,
      message: "Kamu belum masuk. Silakan masuk terlebih dahulu.",
      data: null,
    };
    return NextResponse.json(unauthorizedResponse, { status: 401 });
  }

  try {
    const periode = periodeKuotaSekarang();
    // Pengguna dari sesi login, tanpa mengekspos passwordHash
    const user: PublicUser | null = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        nama: true,
        email: true,
        authProvider: true,
        tahunLahir: true,
        isAdult: true,
        statusPengguna: true,
        tujuanUtama: true,
        createdAt: true,
        deletedAt: true,
        stats: true,
        quotas: {
          // Hanya kuota periode berjalan (reset 01.00 WIB); baris periode
          // sebelumnya tidak boleh ditampilkan seolah masih berlaku.
          where: { periode },
          take: 1,
        },
        consents: true,
        confidenceLogs: {
          orderBy: { tanggal: "asc" },
        },
      },
    });

    if (!user) {
      const unauthorizedResponse: StudentApiResponse = {
        success: false,
        message: "Kamu belum masuk. Silakan masuk terlebih dahulu.",
        data: null,
      };
      return NextResponse.json(unauthorizedResponse, { status: 401 });
    }

    // Periode baru yang belum punya baris kuota berarti kuota penuh;
    // buat barisnya agar respons selalu membawa kuota periode berjalan.
    if (!user.quotas || user.quotas.length === 0) {
      user.quotas = [await ambilAtauBuatKuotaHarian(user.id, periode)];
    }

    // Hanya konten PUBLISHED yang boleh sampai ke student; DRAFT/UNPUBLISHED
    // di level mana pun (unit, lesson, materi, soal) tidak dikirim.
    const rawUnits = await prisma.unit.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { urutan: "asc" },
      include: {
        lessons: {
          where: { status: "PUBLISHED" },
          orderBy: { urutan: "asc" },
          include: {
            materials: {
              where: { status: "PUBLISHED" },
              include: {
                quizQuestions: {
                  where: { status: "PUBLISHED" },
                  // jawabanBenar & penjelasan tidak pernah dikirim ke browser.
                  select: {
                    id: true,
                    materialId: true,
                    pertanyaan: true,
                    opsi: true,
                    status: true,
                  },
                },
              },
            },
            userProgress: {
              where: { userId: user.id },
            },
          },
        },
      },
    });

    const units: Unit[] = rawUnits.map((unit) => ({
      ...unit,
      lessons: unit.lessons.map((lesson) => ({
        ...lesson,
        materials: lesson.materials.map((material) => ({
          ...material,
          quizQuestions: material.quizQuestions.map((question) => ({
            ...question,
            opsi: normalizeStringArray(question.opsi),
          })),
        })),
      })),
    }));

    const rawCaseStudies = await prisma.caseStudy.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
    });

    const caseStudies: CaseStudy[] = rawCaseStudies.map((cs) => ({
      ...cs,
      keyPoints: normalizeKeyPoints(cs.keyPoints),
    }));

    const rawTestSessions = await prisma.testSession.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        metrics: true,
        result: true,
        caseStudy: true,
      },
    });

    const testSessions: TestSession[] = rawTestSessions.map((session) => ({
      ...session,
      metrics: session.metrics
        ? {
            ...session.metrics,
            cakupanKeyPoints: normalizeCakupanKeyPoints(
              session.metrics.cakupanKeyPoints
            ),
          }
        : null,
      result: session.result
        ? {
            ...session.result,
            aiFeedback: normalizeAiFeedback(session.result.aiFeedback),
          }
        : null,
      caseStudy: session.caseStudy
        ? {
            ...session.caseStudy,
            keyPoints: normalizeKeyPoints(session.caseStudy.keyPoints),
          }
        : null,
    }));

    const response: StudentApiResponse = {
      success: true,
      message: "Data mahasiswa berhasil dimuat.",
      data: {
        user,
        units,
        caseStudies,
        testSessions,
      },
      meta: {
        isFallback: false,
        path: requestPath,
        ...(requestId ? { requestId } : {}),
      },
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: unknown) {
    console.error("Student DB query failed:", error);
    const errorResponse: StudentApiResponse = {
      success: false,
      message: "Gagal mengambil data mahasiswa dari database.",
      data: null,
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
