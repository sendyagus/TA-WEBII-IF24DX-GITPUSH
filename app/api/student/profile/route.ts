import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function responsError(message: string, status: number) {
  return NextResponse.json({ success: false, message, data: null }, { status });
}

/**
 * PUT /api/student/profile
 * Body: { nama, statusPengguna, tujuanUtama, tahunLahir?, email? }
 *
 * Memperbarui profil dasar non-sensitif pengguna yang sedang login.
 * Field email dan tahunLahir bersifat tetap (read-only); percobaan
 * mengubahnya ditolak HTTP 400.
 */
export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.deletedAt) {
    return responsError("Anda harus masuk terlebih dahulu.", 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return responsError("Body permintaan bukan JSON yang valid.", 400);
  }

  const { nama, statusPengguna, tujuanUtama, tahunLahir, email } = (body ??
    {}) as {
    nama?: unknown;
    statusPengguna?: unknown;
    tujuanUtama?: unknown;
    tahunLahir?: unknown;
    email?: unknown;
  };

  if (
    email !== undefined &&
    (typeof email !== "string" || email.trim().toLowerCase() !== user.email)
  ) {
    return responsError(
      "Email bersifat tetap (read-only) dan tidak dapat diubah.",
      400
    );
  }

  if (tahunLahir !== undefined && tahunLahir !== user.tahunLahir) {
    return responsError(
      "Tahun lahir bersifat tetap (read-only) dan tidak dapat diubah demi menjaga integritas Age Gate 18+.",
      400
    );
  }

  if (typeof nama !== "string" || nama.trim() === "") {
    return responsError("Nama tidak boleh kosong.", 400);
  }
  if (nama.trim().length > 100) {
    return responsError("Nama maksimal 100 karakter.", 400);
  }

  if (
    statusPengguna !== undefined &&
    statusPengguna !== null &&
    typeof statusPengguna !== "string"
  ) {
    return responsError("Status pengguna harus berupa teks.", 400);
  }
  const statusBersih =
    typeof statusPengguna === "string" && statusPengguna.trim() !== ""
      ? statusPengguna.trim()
      : null;
  if (statusBersih !== null && statusBersih.length > 50) {
    return responsError("Status pengguna maksimal 50 karakter.", 400);
  }

  if (!Array.isArray(tujuanUtama)) {
    return responsError("Tujuan utama harus berupa daftar (array).", 400);
  }
  const tujuanBersih: string[] = [];
  for (const tujuan of tujuanUtama) {
    if (typeof tujuan !== "string" || tujuan.trim() === "") {
      return responsError("Setiap tujuan utama harus berupa teks yang tidak kosong.", 400);
    }
    const teks = tujuan.trim();
    if (teks.length > 100) {
      return responsError("Setiap tujuan utama maksimal 100 karakter.", 400);
    }
    if (!tujuanBersih.includes(teks)) {
      tujuanBersih.push(teks);
    }
  }
  if (tujuanBersih.length > 2) {
    return responsError("Tujuan utama maksimal 2 pilihan.", 400);
  }

  try {
    const profil = await prisma.user.update({
      where: { id: user.id },
      data: {
        nama: nama.trim(),
        statusPengguna: statusBersih,
        tujuanUtama: tujuanBersih,
      },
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
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Profil berhasil diperbarui.",
        profil,
        data: profil,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Gagal memperbarui profil:", error);
    return responsError("Gagal memperbarui profil. Silakan coba lagi.", 500);
  }
}
