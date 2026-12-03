import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/auth";

async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get("user_session")?.value);
  if (!session) return;
  await prisma.user.updateMany({
    where: { id: session.id, uuid: session.uuid },
    data: { mobile_session_version: { increment: 1 } },
  });
}

export async function POST() {
  await revokeCurrentSession();
  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully.",
  });

  // Clear user_session cookie completely
  response.cookies.set("user_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    expires: new Date(0),
    path: "/",
    sameSite: "lax",
  });
  response.cookies.delete("user_session");

  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );

  return response;
}

export async function GET(request: Request) {
  await revokeCurrentSession();
  const url = new URL(request.url);
  const response = NextResponse.redirect(new URL("/auth/login", url.origin));

  // Clear user_session cookie completely
  response.cookies.set("user_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    expires: new Date(0),
    path: "/",
    sameSite: "lax",
  });
  response.cookies.delete("user_session");

  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );

  return response;
}
