import { NextRequest, NextResponse } from "next/server";
import type { ConsentStatus, ConsentType } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  CONSENT_DOC_VERSION,
  STATUS_PENGGUNA_VALID,
  TUJUAN_UTAMA_VALID,
} from "@/lib/registration-validation";

const TIPE_CONSENT_URUT: readonly ConsentType[] = [
  "TERMS_PRIVACY",
  "VOICE_RECORDING",
  "THIRD_PARTY_AI",
];

interface ConsentRow {
  id: string;
  consentType: ConsentType;
  docVersion: string;
  status: ConsentStatus;
  grantedAt: Date;
  revokedAt: Date | null;
}

export interface RingkasanConsentItem {
  consentType: ConsentType;
  granted: boolean;
  status: ConsentStatus;
  docVersion: string;
  grantedAt: string | null;
  revokedAt: string | null;
  updatedAt: string | null;
}

function ringkasConsentPengguna(
  rows: ConsentRow[]
): Record<ConsentType, RingkasanConsentItem> {
  const terbaru = new Map<ConsentType, { row: ConsentRow; waktu: number }>();

  for (const row of rows) {
    const waktu = (
      row.status === "REVOKED" ? (row.revokedAt ?? row.grantedAt) : row.grantedAt
    ).getTime();
    const sebelumnya = terbaru.get(row.consentType);
    // Gunakan >= agar baris yang lebih akhir di urutan query menang saat timestamp sama.
    if (!sebelumnya || waktu >= sebelumnya.waktu) {
      terbaru.set(row.consentType, { row, waktu });
    }
  }

  const hasil = {} as Record<ConsentType, RingkasanConsentItem>;
  for (const tipe of TIPE_CONSENT_URUT) {
    const row = terbaru.get(tipe)?.row;
    if (!row) {
      hasil[tipe] = {
        consentType: tipe,
        granted: false,
        status: "REVOKED",
        docVersion: CONSENT_DOC_VERSION,
        grantedAt: null,
        revokedAt: null,
        updatedAt: null,
      };
      continue;
    }

    const isGranted = row.status === "GRANTED";
    const waktuEfektif = isGranted
      ? row.grantedAt
      : (row.revokedAt ?? row.grantedAt);
    hasil[tipe] = {
      consentType: tipe,
      granted: isGranted,
      status: row.status,
      docVersion: row.docVersion,
      grantedAt: isGranted ? row.grantedAt.toISOString() : null,
      revokedAt: isGranted ? null : waktuEfektif.toISOString(),
      updatedAt: waktuEfektif.toISOString(),
    };
  }
  return hasil;
}

function parseStatusConsent(value: unknown): ConsentStatus | null {
  if (value === true || value === "GRANTED") return "GRANTED";
  if (value === false || value === "REVOKED") return "REVOKED";
  return null;
}

function responsError(message: string, status: number) {
  return NextResponse.json({ success: false, message, data: null }, { status });
}

/**
 * GET /api/student/profile
 *
 * Mengembalikan profil pengguna terautentikasi (email & tahunLahir read-only),
 * riwayat SelfConfidenceLog, serta status dan timestamp terbaru 3 consent.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.deletedAt) {
    return responsError("Anda harus masuk terlebih dahulu.", 401);
  }

  try {
    const record = await prisma.user.findUnique({
      where: { id: user.id },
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
        confidenceLogs: {
          orderBy: { tanggal: "asc" },
          select: {
            id: true,
            nilai: true,
            konteks: true,
            tanggal: true,
          },
        },
        consents: {
          orderBy: [{ grantedAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            consentType: true,
            docVersion: true,
            status: true,
            grantedAt: true,
            revokedAt: true,
          },
        },
      },
    });

    if (!record || record.deletedAt) {
      return responsError("Anda harus masuk terlebih dahulu.", 401);
    }

    const consentDetails = ringkasConsentPengguna(record.consents);
    const profil = {
      id: record.id,
      nama: record.nama,
      email: record.email,
      authProvider: record.authProvider,
      tahunLahir: record.tahunLahir,
      isAdult: record.isAdult,
      statusPengguna: record.statusPengguna,
      tujuanUtama: record.tujuanUtama,
      createdAt: record.createdAt,
      confidenceLogs: record.confidenceLogs,
      consents: {
        terms: consentDetails.TERMS_PRIVACY.granted,
        voice: consentDetails.VOICE_RECORDING.granted,
        ai: consentDetails.THIRD_PARTY_AI.granted,
      },
      consentDetails,
    };

    return NextResponse.json(
      {
        success: true,
        message: "Profil pengguna berhasil dimuat.",
        profil,
        data: profil,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Gagal membaca profil:", error);
    return responsError("Gagal membaca profil. Silakan coba lagi.", 500);
  }
}

/**
 * PATCH /api/student/profile
 * Body: { nama?, statusPengguna?, tujuanUtama? }
 *
 * Memperbarui data profil non-sensitif pengguna secara parsial.
 * Field email dan tahunLahir bersifat tetap (read-only) dan ditolak HTTP 400
 * jika dikirim dengan nilai berbeda.
 */
export async function PATCH(req: NextRequest) {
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

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return responsError("Body permintaan harus berupa objek JSON.", 400);
  }

  const input = body as Record<string, unknown>;

  if (
    input.email !== undefined &&
    (typeof input.email !== "string" ||
      input.email.trim().toLowerCase() !== user.email)
  ) {
    return responsError(
      "Email bersifat tetap (read-only) dan tidak dapat diubah.",
      400
    );
  }

  if (input.tahunLahir !== undefined && input.tahunLahir !== user.tahunLahir) {
    return responsError(
      "Tahun lahir bersifat tetap (read-only) dan tidak dapat diubah demi menjaga integritas Age Gate 18+.",
      400
    );
  }

  const dataUpdate: {
    nama?: string;
    statusPengguna?: string | null;
    tujuanUtama?: string[];
  } = {};

  if (input.nama !== undefined) {
    if (typeof input.nama !== "string" || input.nama.trim() === "") {
      return responsError("Nama tidak boleh kosong.", 400);
    }
    if (input.nama.trim().length > 100) {
      return responsError("Nama maksimal 100 karakter.", 400);
    }
    dataUpdate.nama = input.nama.trim();
  }

  if (input.statusPengguna !== undefined) {
    if (input.statusPengguna === null || input.statusPengguna === "") {
      dataUpdate.statusPengguna = null;
    } else if (typeof input.statusPengguna !== "string") {
      return responsError("Status pengguna harus berupa teks.", 400);
    } else {
      const statusBersih = input.statusPengguna.trim();
      const statusValid =
        (STATUS_PENGGUNA_VALID as readonly string[]).includes(statusBersih) ||
        statusBersih === user.statusPengguna;
      if (!statusValid) {
        return responsError(
          "Status pengguna harus salah satu dari: Mahasiswa, Fresh Graduate, atau Pekerja Muda.",
          400
        );
      }
      dataUpdate.statusPengguna = statusBersih;
    }
  }

  if (input.tujuanUtama !== undefined) {
    if (!Array.isArray(input.tujuanUtama)) {
      return responsError("Tujuan utama harus berupa daftar (array).", 400);
    }
    const tujuanBersih: string[] = [];
    for (const tujuan of input.tujuanUtama) {
      if (typeof tujuan !== "string" || tujuan.trim() === "") {
        return responsError(
          "Setiap tujuan utama harus berupa teks yang tidak kosong.",
          400
        );
      }
      const teks = tujuan.trim();
      const tujuanValid =
        (TUJUAN_UTAMA_VALID as readonly string[]).includes(teks) ||
        user.tujuanUtama.includes(teks);
      if (!tujuanValid) {
        return responsError(
          "Pilihan tujuan utama tidak valid. Gunakan opsi yang tersedia.",
          400
        );
      }
      if (!tujuanBersih.includes(teks)) {
        tujuanBersih.push(teks);
      }
    }
    if (tujuanBersih.length > 2) {
      return responsError("Tujuan utama maksimal 2 pilihan.", 400);
    }
    dataUpdate.tujuanUtama = tujuanBersih;
  }

  const perubahanConsent: Array<{
    consentType: ConsentType;
    status: ConsentStatus;
  }> = [];

  if (input.consents !== undefined) {
    if (
      typeof input.consents !== "object" ||
      input.consents === null ||
      Array.isArray(input.consents)
    ) {
      return responsError("Field consents harus berupa objek JSON.", 400);
    }
    const consentsInput = input.consents as Record<string, unknown>;

    const rawTerms =
      consentsInput.terms !== undefined
        ? consentsInput.terms
        : consentsInput.TERMS_PRIVACY;
    if (rawTerms !== undefined) {
      const parsedTerms = parseStatusConsent(rawTerms);
      if (parsedTerms !== "GRANTED") {
        return responsError(
          "Persetujuan Syarat & Kebijakan Privasi (TERMS_PRIVACY) wajib tetap aktif selama akun digunakan.",
          400
        );
      }
    }

    const rawVoice =
      consentsInput.voice !== undefined
        ? consentsInput.voice
        : consentsInput.VOICE_RECORDING;
    if (rawVoice !== undefined) {
      const parsedVoice = parseStatusConsent(rawVoice);
      if (!parsedVoice) {
        return responsError(
          "Nilai persetujuan perekaman suara harus berupa boolean atau GRANTED/REVOKED.",
          400
        );
      }
      perubahanConsent.push({
        consentType: "VOICE_RECORDING",
        status: parsedVoice,
      });
    }

    const rawAi =
      consentsInput.ai !== undefined
        ? consentsInput.ai
        : consentsInput.THIRD_PARTY_AI;
    if (rawAi !== undefined) {
      const parsedAi = parseStatusConsent(rawAi);
      if (!parsedAi) {
        return responsError(
          "Nilai persetujuan AI pihak ketiga harus berupa boolean atau GRANTED/REVOKED.",
          400
        );
      }
      perubahanConsent.push({
        consentType: "THIRD_PARTY_AI",
        status: parsedAi,
      });
    }
  }

  if (Object.keys(dataUpdate).length === 0 && perubahanConsent.length === 0) {
    return responsError(
      "Tidak ada perubahan profil atau persetujuan yang dikirim untuk diperbarui.",
      400
    );
  }

  try {
    const record = await prisma.$transaction(async (tx) => {
      if (perubahanConsent.length > 0) {
        const waktuSekarang = new Date();
        for (const item of perubahanConsent) {
          await tx.consent.create({
            data: {
              userId: user.id,
              consentType: item.consentType,
              docVersion: CONSENT_DOC_VERSION,
              status: item.status,
              grantedAt: waktuSekarang,
              revokedAt: item.status === "REVOKED" ? waktuSekarang : null,
            },
          });
        }
      }

      const selectProfil = {
        id: true,
        nama: true,
        email: true,
        authProvider: true,
        tahunLahir: true,
        isAdult: true,
        statusPengguna: true,
        tujuanUtama: true,
        createdAt: true,
        confidenceLogs: {
          orderBy: { tanggal: "asc" as const },
          select: {
            id: true,
            nilai: true,
            konteks: true,
            tanggal: true,
          },
        },
        consents: {
          orderBy: [{ grantedAt: "asc" as const }, { id: "asc" as const }],
          select: {
            id: true,
            consentType: true,
            docVersion: true,
            status: true,
            grantedAt: true,
            revokedAt: true,
          },
        },
      };

      if (Object.keys(dataUpdate).length > 0) {
        return tx.user.update({
          where: { id: user.id },
          data: dataUpdate,
          select: selectProfil,
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: selectProfil,
      });
    });

    const consentDetails = ringkasConsentPengguna(record.consents);
    const profil = {
      id: record.id,
      nama: record.nama,
      email: record.email,
      authProvider: record.authProvider,
      tahunLahir: record.tahunLahir,
      isAdult: record.isAdult,
      statusPengguna: record.statusPengguna,
      tujuanUtama: record.tujuanUtama,
      createdAt: record.createdAt,
      confidenceLogs: record.confidenceLogs,
      consents: {
        terms: consentDetails.TERMS_PRIVACY.granted,
        voice: consentDetails.VOICE_RECORDING.granted,
        ai: consentDetails.THIRD_PARTY_AI.granted,
      },
      consentDetails,
    };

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
    console.error("Gagal memperbarui profil (PATCH):", error);
    return responsError("Gagal memperbarui profil. Silakan coba lagi.", 500);
  }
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
