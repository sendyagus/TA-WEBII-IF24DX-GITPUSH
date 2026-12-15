import { NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  clearUserSessionCookie,
} from "@/lib/auth";

export async function POST() {
  await clearUserSessionCookie();
  await clearAdminSessionCookie();
  return NextResponse.json(
    { success: true, message: "Berhasil keluar dari TAMPIL.", data: null },
    { status: 200 }
  );
}
