import { NextResponse, connection } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { readBoundedJson, validatePassword, PASSWORD_HASH_ROUNDS } from "@/lib/mobile-security";

export async function POST(request: Request) {
  await connection();

  try {
    const parsed = await readBoundedJson<{
      token?: unknown; email?: unknown; newPassword?: unknown; confirmPassword?: unknown;
    }>(request);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: parsed.status === 413 ? "Request body is too large." : "Invalid JSON request." },
        { status: parsed.status }
      );
    }
    const body = parsed.value;
    const { token, email, newPassword, confirmPassword } = body;

    if (typeof token !== "string" || typeof email !== "string" || typeof newPassword !== "string" || !token || !email || !newPassword) {
      return NextResponse.json(
        { success: false, message: "Missing required parameters." },
        { status: 400 }
      );
    }

    const passwordIssue = validatePassword(newPassword);
    if (passwordIssue) {
      return NextResponse.json(
        { success: false, message: passwordIssue },
        { status: 400 }
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: "Passwords do not match." },
        { status: 400 }
      );
    }

    // Verify token and validity window
    const user = await prisma.user.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        reset_token: token,
        reset_token_expiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "The password reset link is invalid or has expired. Please request a new one.",
        },
        { status: 400 }
      );
    }

    // Hash new password and clear token
    const hashedPassword = await bcrypt.hash(newPassword, PASSWORD_HASH_ROUNDS);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        reset_token: null,
        reset_token_expiry: null,
        mobile_session_version: { increment: 1 },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Password reset successful! You can now log in with your new password.",
    });
  } catch (error) {
    console.error("POST /api/auth/reset-password error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
