import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { AdminUser, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Sesi berbasis cookie bertanda tangan HMAC-SHA256.
 *
 * Nilai cookie: <payload base64url>.<tanda tangan base64url>
 * Payload JSON: { sub, kind: "user" | "admin", exp } (exp = detik epoch).
 * Tanda tangan dan masa berlaku diverifikasi sebelum lookup Prisma.
 */

export const USER_SESSION_COOKIE = "tampil_session";
export const ADMIN_SESSION_COOKIE = "tampil_admin_session";

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 hari
const DEV_ONLY_SECRET = "tampil-dev-only-session-secret-jangan-dipakai-di-production";

type SessionKind = "user" | "admin";

interface SessionPayload {
  sub: string;
  kind: SessionKind;
  exp: number;
}

let devSecretWarningShown = false;

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32) {
      throw new Error(
        "SESSION_SECRET wajib diatur dan minimal 32 karakter di production. Tambahkan SESSION_SECRET yang panjang dan acak ke environment variables server."
      );
    }
    return secret;
  }
  if (secret) {
    return secret;
  }
  // Fallback development hanya bila env benar-benar kosong.
  if (!devSecretWarningShown) {
    devSecretWarningShown = true;
    console.warn(
      "SESSION_SECRET kosong: memakai secret khusus development. Atur SESSION_SECRET (minimal 32 karakter) sebelum production."
    );
  }
  return DEV_ONLY_SECRET;
}

/**
 * Validasi konfigurasi SESSION_SECRET tanpa membuat sesi. Dipanggil
 * sebelum operasi yang tidak boleh terlanjur tersimpan (mis. transaksi
 * register) agar kegagalan konfigurasi tidak meninggalkan data yatim.
 */
export function assertSessionSecretConfigured(): void {
  getSessionSecret();
}

function signPayload(payload: SessionPayload): string {
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = createHmac("sha256", getSessionSecret())
    .update(payloadPart)
    .digest("base64url");
  return `${payloadPart}.${signature}`;
}

function verifyToken(token: string, expectedKind: SessionKind): string | null {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }
  const [payloadPart, signaturePart] = parts;

  const expectedSignature = createHmac("sha256", getSessionSecret())
    .update(payloadPart)
    .digest();
  const actualSignature = Buffer.from(signaturePart, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    );
  } catch {
    return null;
  }

  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  const { sub, kind, exp } = payload as Partial<SessionPayload>;
  if (typeof sub !== "string" || !sub || kind !== expectedKind) {
    return null;
  }
  if (typeof exp !== "number" || exp <= Math.floor(Date.now() / 1000)) {
    return null;
  }
  return sub;
}

function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

async function setSessionCookie(
  name: string,
  kind: SessionKind,
  subjectId: string
): Promise<void> {
  const token = signPayload({
    sub: subjectId,
    kind,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  });
  const cookieStore = await cookies();
  cookieStore.set(name, token, sessionCookieOptions(SESSION_MAX_AGE_SECONDS));
}

async function clearSessionCookie(name: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(name, "", sessionCookieOptions(0));
}

export async function setUserSessionCookie(userId: string): Promise<void> {
  await setSessionCookie(USER_SESSION_COOKIE, "user", userId);
}

export async function setAdminSessionCookie(adminId: string): Promise<void> {
  await setSessionCookie(ADMIN_SESSION_COOKIE, "admin", adminId);
}

export async function clearUserSessionCookie(): Promise<void> {
  await clearSessionCookie(USER_SESSION_COOKIE);
}

export async function clearAdminSessionCookie(): Promise<void> {
  await clearSessionCookie(ADMIN_SESSION_COOKIE);
}

/**
 * Pengguna (siswa) dari cookie sesi, atau null bila tidak login /
 * token tidak valid / akun sudah dihapus.
 */
export async function getSessionUser(): Promise<User | null> {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  const userId = verifyToken(token, "user");
  if (!userId) {
    return null;
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) {
    return null;
  }
  return user;
}

/**
 * Admin dari cookie sesi admin, atau null bila tidak login /
 * token tidak valid / status admin bukan "active".
 */
export async function getSessionAdmin(): Promise<AdminUser | null> {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  const adminId = verifyToken(token, "admin");
  if (!adminId) {
    return null;
  }
  const admin = await prisma.adminUser.findUnique({ where: { id: adminId } });
  if (!admin || admin.status !== "active" || admin.role !== "admin") {
    return null;
  }
  return admin;
}
