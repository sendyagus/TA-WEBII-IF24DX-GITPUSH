/**
 * Skrip verifikasi non-destruktif Tahap 2 (Domain Bika: Age Gate 18+, 3 Consent, & Profil).
 *
 * Cara pakai (pastikan server Next.js berjalan di BASE_URL):
 *   node --env-file=.env scripts/verify-tahap2-bika.mjs
 *
 * Skrip ini TIDAK mencetak nilai kredensial .env dan TIDAK meninggalkan akun
 * dummy di database (membersihkan email uji sementara pada blok finally).
 */

import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const prisma = new PrismaClient();

const testEmail = `uji-tahap2-${Date.now()}@example.test`;
const testPassword = "PasswordUji123!";
const tahunBerjalanWib = new Date(
  Date.now() + 7 * 60 * 60 * 1000
).getUTCFullYear();

function extractSessionCookie(res) {
  const setCookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  for (const header of setCookies) {
    const match = header.match(/^(tampil_session=[^;]+)/);
    if (match) return match[1];
  }
  const raw = res.headers.get("set-cookie") || "";
  const match = raw.match(/(tampil_session=[^;]+)/);
  return match ? match[1] : null;
}

async function postJson(path, body, cookie) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, res };
}

async function requestJson(method, path, body, cookie) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function main() {
  const hasil = [];
  let sessionCookie = null;

  try {
    // 1. Registrasi usia < 18 tahun
    const resUnderage = await postJson("/api/auth/register", {
      nama: "Uji Di Bawah Umur",
      email: testEmail,
      password: testPassword,
      tahunLahir: tahunBerjalanWib - 17,
      statusPengguna: "Mahasiswa",
      tujuanUtama: ["Presentasi"],
      percayaDiri: 3,
      consents: { terms: true, voice: true, ai: true },
    });
    assert.equal(resUnderage.status, 400);
    const dbAfterUnderage = await prisma.user.findUnique({
      where: { email: testEmail },
      select: { id: true },
    });
    assert.equal(dbAfterUnderage, null);
    hasil.push({
      no: 1,
      skenario: "Registrasi usia < 18 tahun",
      http: resUnderage.status,
      status: "PASS",
    });

    // 2. Registrasi salah satu consent false
    const resConsentFalse = await postJson("/api/auth/register", {
      nama: "Uji Consent False",
      email: testEmail,
      password: testPassword,
      tahunLahir: tahunBerjalanWib - 21,
      statusPengguna: "Mahasiswa",
      tujuanUtama: ["Presentasi"],
      percayaDiri: 3,
      consents: { terms: true, voice: false, ai: true },
    });
    assert.equal(resConsentFalse.status, 400);
    hasil.push({
      no: 2,
      skenario: "Registrasi consent false",
      http: resConsentFalse.status,
      status: "PASS",
    });

    // 3. Registrasi valid & cek duplikat email (409)
    const resValid = await postJson("/api/auth/register", {
      nama: "Uji Valid Tahap 2",
      email: testEmail,
      password: testPassword,
      tahunLahir: tahunBerjalanWib - 21,
      statusPengguna: "Mahasiswa",
      tujuanUtama: ["Presentasi"],
      percayaDiri: 4,
      consents: { terms: true, voice: true, ai: true },
    });
    assert.equal(resValid.status, 201);
    sessionCookie = extractSessionCookie(resValid.res);
    assert.ok(sessionCookie, "Cookie sesi harus diterbitkan saat register");

    const resDuplicate = await postJson("/api/auth/register", {
      nama: "Uji Duplikat",
      email: testEmail,
      password: testPassword,
      tahunLahir: tahunBerjalanWib - 21,
      statusPengguna: "Mahasiswa",
      tujuanUtama: ["Presentasi"],
      percayaDiri: 4,
      consents: { terms: true, voice: true, ai: true },
    });
    assert.equal(resDuplicate.status, 409);
    hasil.push({
      no: 3,
      skenario: "Registrasi valid & duplikat email",
      http: `${resValid.status} / ${resDuplicate.status}`,
      status: "PASS",
    });

    // 4. Akses profil tanpa cookie sesi
    const resNoAuthApi = await requestJson("GET", "/api/student/profile");
    assert.equal(resNoAuthApi.status, 401);
    const resNoAuthPage = await fetch(`${BASE_URL}/profil`, {
      redirect: "manual",
    });
    assert.ok(
      resNoAuthPage.status === 307 || resNoAuthPage.status === 302,
      `Expected redirect 307/302, got ${resNoAuthPage.status}`
    );
    hasil.push({
      no: 4,
      skenario: "Akses profil tanpa sesi",
      http: `API ${resNoAuthApi.status} / Page ${resNoAuthPage.status}`,
      status: "PASS",
    });

    // 5. Percobaan ubah tahunLahir & email melalui PUT dan PATCH
    const resPutBirthYear = await requestJson(
      "PUT",
      "/api/student/profile",
      {
        nama: "Uji Valid Tahap 2",
        statusPengguna: "Mahasiswa",
        tujuanUtama: ["Presentasi"],
        tahunLahir: tahunBerjalanWib - 25,
      },
      sessionCookie
    );
    assert.equal(resPutBirthYear.status, 400);

    const resPatchEmail = await requestJson(
      "PATCH",
      "/api/student/profile",
      { email: `lain-${testEmail}` },
      sessionCookie
    );
    assert.equal(resPatchEmail.status, 400);
    hasil.push({
      no: 5,
      skenario: "Penguncian tahunLahir & email (PUT/PATCH)",
      http: `PUT ${resPutBirthYear.status} / PATCH ${resPatchEmail.status}`,
      status: "PASS",
    });

    // 6. Percobaan menonaktifkan TERMS_PRIVACY (#1)
    const resDisableTerms = await requestJson(
      "PATCH",
      "/api/student/profile",
      { consents: { terms: false } },
      sessionCookie
    );
    assert.equal(resDisableTerms.status, 400);
    hasil.push({
      no: 6,
      skenario: "Tolak nonaktifkan TERMS_PRIVACY (#1)",
      http: resDisableTerms.status,
      status: "PASS",
    });

    // 7. Toggle consent suara (#2) & AI (#3) independen (append-only)
    const resToggleVoice = await requestJson(
      "PATCH",
      "/api/student/profile",
      { consents: { voice: false } },
      sessionCookie
    );
    assert.equal(resToggleVoice.status, 200);
    const voiceDetail =
      resToggleVoice.json?.data?.consentDetails?.VOICE_RECORDING;
    const aiDetail = resToggleVoice.json?.data?.consentDetails?.THIRD_PARTY_AI;
    assert.equal(voiceDetail?.granted, false);
    assert.equal(voiceDetail?.grantedAt, null);
    assert.ok(voiceDetail?.revokedAt, "revokedAt harus terisi pada REVOKED");
    assert.equal(aiDetail?.granted, true);
    hasil.push({
      no: 7,
      skenario: "Toggle consent suara & AI independen",
      http: resToggleVoice.status,
      status: "PASS",
    });

    console.table(hasil);
  } finally {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Verifikasi Tahap 2 gagal:", err);
  process.exit(1);
});
