import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getTargetUrl(path: string, request: NextRequest): URL {
  return new URL(path, request.nextUrl.origin);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get("user_session")?.value;
  let session = await verifySessionToken(sessionCookie);
  if (session) {
    const currentUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: { uuid: true, level: true, mobile_session_version: true },
    });
    if (
      !currentUser ||
      currentUser.uuid !== session.uuid ||
      session.mobile_session_version !== currentUser.mobile_session_version
    ) {
      session = null;
    } else {
      session.level = currentUser.level;
    }
  }

  // 1. PROTEKSI ROUTE ADMIN (/admin & /admin/*)
  if (pathname.startsWith("/admin")) {
    // Jika belum login, redirect ke /auth/login
    if (!session) {
      const loginUrl = getTargetUrl("/auth/login", request);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Jika sudah login tapi level bukan Admin, tolak dan alihkan ke /member
    if (session.level !== "Admin") {
      return NextResponse.redirect(getTargetUrl("/member", request));
    }

    return NextResponse.next();
  }

  // 2. PROTEKSI ROUTE MEMBER (/member & /member/*) & MERCHANT (/merchant & /merchant/*)
  if (pathname.startsWith("/member") || pathname.startsWith("/merchant")) {
    // Jika belum login, redirect ke /auth/login
    if (!session) {
      const loginUrl = getTargetUrl("/auth/login", request);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/api/member") || pathname.startsWith("/api/merchant")) {
    if (!session) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  // 3. PROTEKSI API ADMIN (/api/admin & /api/admin/*)
  if (pathname.startsWith("/api/admin")) {
    if (!session) {
      return NextResponse.json(
        {
          success: false,
          message: "Akses ditolak: Anda harus login untuk mengakses endpoint ini.",
        },
        { status: 401 }
      );
    }

    if (session.level !== "Admin") {
      return NextResponse.json(
        {
          success: false,
          message: "Akses ditolak: Hanya pengguna dengan level Admin yang diizinkan.",
        },
        { status: 403 }
      );
    }

    return NextResponse.next();
  }

  // 4. ROUTE AUTH (/auth/login & /auth/register)
  // Jika user sudah login, arahkan ke dashboard masing-masing agar tidak perlu login ulang
  if (pathname === "/auth/login" || pathname === "/auth/register") {
    if (session) {
      const redirectTarget = session.level === "Admin" ? "/admin" : "/member";
      return NextResponse.redirect(getTargetUrl(redirectTarget, request));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/member/:path*",
    "/merchant/:path*",
    "/api/admin/:path*",
    "/api/member/:path*",
    "/api/merchant/:path*",
    "/auth/login",
    "/auth/register",
  ],
};
