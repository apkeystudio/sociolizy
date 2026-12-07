import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getTargetUrl(path: string, request: NextRequest): URL {
  return new URL(path, request.nextUrl.origin);
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // 0. Permanently de-index removed Merchant routes so Google drops them from its index
  if (pathname === "/merchant" || pathname.startsWith("/merchant/")) {
    return new NextResponse("Gone", {
      status: 410,
      headers: {
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  // Clean up legacy /auth/login?redirect=/merchant/... links from Search Console
  if (pathname.startsWith("/auth/")) {
    const redirectParam = searchParams.get("redirect")?.trim() || "";
    if (redirectParam === "/merchant" || redirectParam.startsWith("/merchant/")) {
      const cleanLoginUrl = getTargetUrl("/auth/login", request);
      const res = NextResponse.redirect(cleanLoginUrl, 301);
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }
  }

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

  // 2. PROTEKSI ROUTE MEMBER (/member & /member/*)
  if (pathname.startsWith("/member")) {
    // Jika belum login, redirect ke /auth/login
    if (!session) {
      const loginUrl = getTargetUrl("/auth/login", request);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/api/member")) {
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

  // 4. ROUTE AUTH (/auth/login, /auth/register, /auth/forgot-password)
  // Jika user sudah login, arahkan ke dashboard masing-masing agar tidak perlu login ulang
  if (pathname === "/auth/login" || pathname === "/auth/register") {
    if (session) {
      const redirectTarget = session.level === "Admin" ? "/admin" : "/member";
      return NextResponse.redirect(getTargetUrl(redirectTarget, request));
    }
  }

  const response = NextResponse.next();
  if (pathname.startsWith("/auth/") && search.length > 0) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/member/:path*",
    "/api/admin/:path*",
    "/api/member/:path*",
    "/merchant",
    "/merchant/:path*",
    "/auth/login",
    "/auth/register",
    "/auth/forgot-password",
  ],
};
