import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { sendPasswordResetEmail } from "@/lib/resend";
import { validateMobileApp } from "@/lib/mobile-auth";
import { checkMobileRateLimits, rateLimitResponse, readBoundedJson } from "@/lib/mobile-security";

/**
 * POST /api/mobile/v1/auth/forgot-password
 * Request a password reset link/token
 */
export async function POST(request: Request) {
  try {
    const appCheck = await validateMobileApp(request);
    if (!appCheck.valid) {
      return appCheck.errorResponse!;
    }

    const ipLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-password-reset-ip", limit: 20, windowSeconds: 3600 },
    ]);
    const ipLimitResponse = rateLimitResponse(ipLimit);
    if (ipLimitResponse) return ipLimitResponse;

    const parsed = await readBoundedJson<{ identifier?: unknown }>(request);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: parsed.status === 413 ? "Ukuran permintaan terlalu besar." : "Format JSON tidak valid." },
        { status: parsed.status }
      );
    }
    const body = parsed.value;
    const { identifier } = body;

    if (!identifier || typeof identifier !== "string" || !identifier.trim()) {
      return NextResponse.json(
        { success: false, message: "Email atau username wajib diisi" },
        { status: 400 }
      );
    }

    const trimmed = identifier.trim();
    if (trimmed.length > 254) {
      return NextResponse.json({
        success: true,
        message: "Jika akun dengan username atau email tersebut terdaftar, tautan reset password telah dikirim ke email Anda.",
      });
    }
    const targetLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-password-reset-target", subject: trimmed, limit: 3, windowSeconds: 3600 },
    ]);
    const targetLimitResponse = rateLimitResponse(targetLimit);
    if (targetLimitResponse) return targetLimitResponse;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: trimmed.toLowerCase(), mode: "insensitive" } },
          { username: { equals: trimmed, mode: "insensitive" } },
        ],
      },
    });

    if (user && user.email) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: {
          reset_token: resetToken,
          reset_token_expiry: expiry,
        },
      });

      try {
        await sendPasswordResetEmail({
          email: user.email,
          username: user.username,
          resetToken,
        });
      } catch (err) {
        console.warn("Resend email failed:", err);
      }
    }

    return NextResponse.json({
      success: true,
      message:
        "Jika akun dengan username atau email tersebut terdaftar, tautan reset password telah dikirim ke email Anda.",
    });
  } catch (error) {
    console.error("POST /api/mobile/v1/auth/forgot-password error:", error);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan internal pada server" },
      { status: 500 }
    );
  }
}

