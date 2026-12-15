import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "@/lib/password";
import {
  checkLoginRateLimit,
  loginRateLimitKey,
  recordLoginFailure,
  resetLoginRateLimit,
} from "@/lib/login-rate-limit";
import {
  clearAdminSessionCookie,
  clearUserSessionCookie,
  setAdminSessionCookie,
  setUserSessionCookie,
} from "@/lib/auth";
import { decideLoginRole, loginRedirectForRole } from "@/lib/login-role";

function errorResponse(
  message: string,
  status: number,
  headers?: Record<string, string>
) {
  return NextResponse.json(
    { success: false, message, data: null },
    { status, headers }
  );
}

function clientIp(req: NextRequest): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Login satu pintu untuk student dan admin.
 *
 * Kredensial diperiksa ke tabel AdminUser dan User; role terdeteksi
 * otomatis dari akun yang kata sandinya cocok (admin aktif didahulukan
 * bila cocok di kedua tabel). Pesan error selalu generik agar tidak
 * membocorkan email terdaftar di tabel mana.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Body permintaan harus berupa JSON yang valid.", 400);
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || !password) {
    return errorResponse("Email dan kata sandi wajib diisi.", 400);
  }
  if (password.length < 8 || password.length > 128) {
    return errorResponse("Kata sandi harus 8 sampai 128 karakter.", 400);
  }

  const rateLimitKey = loginRateLimitKey(clientIp(req), email);
  const rateLimit = checkLoginRateLimit(rateLimitKey);
  if (!rateLimit.allowed) {
    return errorResponse(
      "Terlalu banyak percobaan masuk yang gagal. Silakan coba lagi nanti.",
      429,
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  try {
    const [admin, user] = await Promise.all([
      prisma.adminUser.findUnique({ where: { email } }),
      prisma.user.findUnique({ where: { email } }),
    ]);

    // Selalu jalankan verifyPassword untuk kedua tabel (hash dummy bila
    // akun tidak ditemukan) agar waktu respons seragam dan tidak menjadi
    // oracle enumerasi email.
    const [adminPasswordMatches, studentPasswordMatches] = await Promise.all([
      verifyPassword(password, admin?.passwordHash ?? DUMMY_PASSWORD_HASH),
      verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH),
    ]);

    const role = decideLoginRole({
      adminMatches:
        Boolean(admin) && admin?.status === "active" && adminPasswordMatches,
      studentMatches:
        Boolean(user) && !user?.deletedAt && studentPasswordMatches,
    });

    if (role !== null) {
      resetLoginRateLimit(rateLimitKey);
    }

    if (role === "admin" && admin) {
      const updated = await prisma.adminUser.update({
        where: { id: admin.id },
        data: { lastLoginAt: new Date() },
      });

      await clearUserSessionCookie();
      await setAdminSessionCookie(updated.id);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- membuang passwordHash dari respons
      const { passwordHash: _passwordHash, ...publicAdmin } = updated;
      return NextResponse.json(
        {
          success: true,
          message: "Berhasil masuk. Selamat datang kembali di TAMPIL!",
          data: {
            role,
            redirectTo: loginRedirectForRole(role),
            admin: publicAdmin,
          },
        },
        { status: 200 }
      );
    }

    if (role === "student" && user) {
      await clearAdminSessionCookie();
      await setUserSessionCookie(user.id);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- membuang passwordHash dari respons
      const { passwordHash: _passwordHash, ...publicUser } = user;
      return NextResponse.json(
        {
          success: true,
          message: "Berhasil masuk. Selamat datang kembali di TAMPIL!",
          data: {
            role,
            redirectTo: loginRedirectForRole(role),
            user: publicUser,
          },
        },
        { status: 200 }
      );
    }

    recordLoginFailure(rateLimitKey);
    return errorResponse("Email atau kata sandi salah.", 401);
  } catch (error: unknown) {
    console.error("Login gagal:", error);
    return errorResponse(
      "Gagal masuk karena kesalahan server. Silakan coba lagi.",
      500
    );
  }
}
