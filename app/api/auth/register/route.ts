import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import {
  assertSessionSecretConfigured,
  clearAdminSessionCookie,
  setUserSessionCookie,
} from "@/lib/auth";

const STATUS_PENGGUNA_VALID = [
  "Mahasiswa",
  "Fresh Graduate",
  "Pekerja Muda",
] as const;

const TUJUAN_UTAMA_VALID = [
  "Percakapan sehari-hari",
  "Diskusi & kerja kelompok",
  "Presentasi",
  "Public speaking & organisasi",
] as const;

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, message, data: null },
    { status }
  );
}

/** Periode kuota hari ini: tanggal WIB dikurangi 1 jam, format YYYY-MM-DD. */
function periodeKuotaHariIni(): string {
  // WIB = UTC+7; dikurangi 1 jam berarti UTC+6.
  return new Date(Date.now() + 6 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function tahunBerjalanWib(): number {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).getUTCFullYear();
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Body permintaan harus berupa JSON yang valid.", 400);
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const nama = typeof input.nama === "string" ? input.nama.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const tahunLahir = input.tahunLahir;
  const statusPengguna = input.statusPengguna;
  const tujuanUtama = input.tujuanUtama;
  const percayaDiri = input.percayaDiri;
  const consents = (input.consents ?? {}) as Record<string, unknown>;

  if (!nama) {
    return errorResponse("Nama wajib diisi.", 400);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse("Alamat email tidak valid.", 400);
  }
  if (password.length < 8 || password.length > 128) {
    return errorResponse("Kata sandi harus 8 sampai 128 karakter.", 400);
  }
  if (typeof tahunLahir !== "number" || !Number.isInteger(tahunLahir)) {
    return errorResponse("Tahun lahir harus berupa bilangan bulat.", 400);
  }
  const tahunBerjalan = tahunBerjalanWib();
  if (tahunBerjalan - tahunLahir < 18) {
    return errorResponse(
      "TAMPIL hanya untuk pengguna berusia 18 tahun ke atas, sehingga pendaftaran tidak dapat dilanjutkan dan data kamu tidak disimpan.",
      400
    );
  }
  if (tahunLahir < tahunBerjalan - 100) {
    return errorResponse(
      "Tahun lahir tidak valid. Periksa kembali tahun lahir kamu.",
      400
    );
  }
  if (
    typeof statusPengguna !== "string" ||
    !(STATUS_PENGGUNA_VALID as readonly string[]).includes(statusPengguna)
  ) {
    return errorResponse(
      "Status pengguna harus salah satu dari: Mahasiswa, Fresh Graduate, atau Pekerja Muda.",
      400
    );
  }
  if (
    !Array.isArray(tujuanUtama) ||
    tujuanUtama.length < 1 ||
    tujuanUtama.length > 2 ||
    tujuanUtama.some(
      (tujuan) =>
        typeof tujuan !== "string" ||
        !(TUJUAN_UTAMA_VALID as readonly string[]).includes(tujuan)
    ) ||
    new Set(tujuanUtama).size !== tujuanUtama.length
  ) {
    return errorResponse(
      "Pilih 1 sampai 2 tujuan utama dari pilihan yang tersedia.",
      400
    );
  }
  if (
    typeof percayaDiri !== "number" ||
    !Number.isInteger(percayaDiri) ||
    percayaDiri < 1 ||
    percayaDiri > 5
  ) {
    return errorResponse(
      "Tingkat percaya diri harus berupa bilangan bulat 1 sampai 5.",
      400
    );
  }
  if (
    consents.terms !== true ||
    consents.voice !== true ||
    consents.ai !== true
  ) {
    return errorResponse(
      "Ketiga persetujuan (syarat & privasi, perekaman suara, dan pemrosesan AI pihak ketiga) wajib disetujui untuk mendaftar.",
      400
    );
  }

  try {
    // Validasi SESSION_SECRET sebelum transaksi agar akun tidak tercipta
    // lalu permintaan gagal 500 saat cookie sesi dibuat.
    assertSessionSecretConfigured();

    const [existing, existingAdmin] = await Promise.all([
      prisma.user.findUnique({
        where: { email },
        select: { id: true },
      }),
      prisma.adminUser.findUnique({
        where: { email },
        select: { id: true },
      }),
    ]);
    if (existing || existingAdmin) {
      return errorResponse(
        "Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.",
        409
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          nama,
          email,
          passwordHash,
          tahunLahir,
          isAdult: true,
          statusPengguna,
          tujuanUtama: tujuanUtama as string[],
        },
      });

      await tx.userStats.create({
        data: { userId: created.id },
      });

      await tx.userQuota.create({
        data: {
          userId: created.id,
          periode: periodeKuotaHariIni(),
        },
      });

      await tx.consent.createMany({
        data: [
          {
            userId: created.id,
            consentType: "TERMS_PRIVACY",
            status: "GRANTED",
          },
          {
            userId: created.id,
            consentType: "VOICE_RECORDING",
            status: "GRANTED",
          },
          {
            userId: created.id,
            consentType: "THIRD_PARTY_AI",
            status: "GRANTED",
          },
        ],
      });

      await tx.selfConfidenceLog.create({
        data: {
          userId: created.id,
          nilai: percayaDiri,
          konteks: "onboarding",
        },
      });

      return created;
    });

    await clearAdminSessionCookie();
    await setUserSessionCookie(user.id);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- membuang passwordHash dari respons
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return NextResponse.json(
      {
        success: true,
        message: "Pendaftaran berhasil. Selamat datang di TAMPIL!",
        data: { user: publicUser },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const code = (error as { code?: unknown } | null)?.code;
    if (code === "P2002") {
      return errorResponse(
        "Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.",
        409
      );
    }
    console.error("Register gagal:", error);
    return errorResponse(
      "Pendaftaran gagal karena kesalahan server. Silakan coba lagi.",
      500
    );
  }
}
