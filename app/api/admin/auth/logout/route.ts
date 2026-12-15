import { NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  clearUserSessionCookie,
} from "@/lib/auth";

export async function POST() {
  await clearAdminSessionCookie();
  await clearUserSessionCookie();
  return NextResponse.json(
    { success: true, message: "Berhasil keluar dari akun admin.", data: null },
    { status: 200 }
  );
}
