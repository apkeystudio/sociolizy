import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getDiscoveredRegions, getDiscoveredServers, getActiveClusterConfig } from "@/lib/server-db";
import { allocateRollingServerNode } from "@/lib/mongodb";
import { sendRegistrationEmail } from "@/lib/resend";
import { createSessionToken } from "@/lib/auth";
import { validateMobileApp } from "@/lib/mobile-auth";
import { getRegistrationEmailIssue } from "@/lib/registration-email";
import { checkMobileRateLimits, rateLimitResponse, readBoundedJson, validatePassword, PASSWORD_HASH_ROUNDS, NO_STORE_HEADERS } from "@/lib/mobile-security";

/**
 * GET /api/mobile/v1/auth/register
 * Returns available server areas / cluster regions for registration
 */
export async function GET(request: Request) {
  try {
    const appCheck = await validateMobileApp(request);
    if (!appCheck.valid) {
      return appCheck.errorResponse!;
    }

    const allConfigured = getDiscoveredServers().filter((s) => s.isConfigured);
    const regions = getDiscoveredRegions();

    return NextResponse.json({
      success: true,
      data: {
        defaultRegion: "AUTO",
        regions: [
          {
            code: "AUTO",
            name: "⚡ Otomatis (Rotasi Beban Server Terbaik)",
            flag: "🌐",
            serversCount: allConfigured.length,
          },
          ...regions.map((r) => ({
            code: r.code,
            name: r.name,
            flag: r.flag,
            serversCount: r.serversCount,
          })),
        ],
        servers: allConfigured.map((s) => ({
          id: s.id,
          group: s.group,
          serverIndex: s.serverIndex,
          name: `${s.regionName} (Node ${s.serverIndex})`,
          flag: s.flag,
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/mobile/v1/auth/register error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memuat pilihan server cluster" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/mobile/v1/auth/register
 * Mobile user registration with server_area selection and auto-rolling rotation
 */
export async function POST(request: Request) {
  try {
    const appCheck = await validateMobileApp(request);
    if (!appCheck.valid) {
      return appCheck.errorResponse!;
    }

    const ipLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-register-ip", limit: 10, windowSeconds: 3600 },
    ]);
    const ipLimitResponse = rateLimitResponse(ipLimit);
    if (ipLimitResponse) return ipLimitResponse;

    const parsed = await readBoundedJson<{
      username?: unknown; email?: unknown; password?: unknown; confirmPassword?: unknown;
      server_area?: unknown; server_region?: unknown; name?: unknown;
    }>(request);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: parsed.status === 413 ? "Ukuran permintaan terlalu besar." : "Format JSON tidak valid." },
        { status: parsed.status }
      );
    }
    const body = parsed.value;
    const { username, email, password, confirmPassword, server_area, server_region, name } = body;

    const areaInput = server_area ?? server_region ?? "AUTO";
    if (typeof areaInput !== "string" || areaInput.length > 32) {
      return NextResponse.json({ success: false, message: "Area server tidak valid." }, { status: 400 });
    }
    const selectedArea = areaInput.toUpperCase().trim();

    if (
      typeof username !== "string" || typeof email !== "string" ||
      typeof password !== "string" || !username.trim() || !email.trim() || !password
    ) {
      return NextResponse.json(
        { success: false, message: "Username, email, dan password wajib diisi" },
        { status: 400 }
      );
    }

    if (username.trim().length < 3 || username.trim().length > 32) {
      return NextResponse.json(
        { success: false, message: "Username minimal 3 karakter dan maksimal 32 karakter" },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(username.trim())) {
      return NextResponse.json(
        { success: false, message: "Username hanya boleh berisi huruf, angka, titik, underscore, atau tanda hubung" },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 254 || (name !== undefined && name !== null && (typeof name !== "string" || name.length > 100))) {
      return NextResponse.json({ success: false, message: "Data akun melebihi batas yang diizinkan." }, { status: 400 });
    }

    const passwordIssue = validatePassword(password);
    if (passwordIssue) {
      return NextResponse.json({ success: false, message: passwordIssue }, { status: 400 });
    }

    const emailLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-register-email", subject: cleanEmail, limit: 3, windowSeconds: 3600 },
    ]);
    const emailLimitResponse = rateLimitResponse(emailLimit);
    if (emailLimitResponse) return emailLimitResponse;
    const emailIssue = getRegistrationEmailIssue(cleanEmail);
    if (emailIssue === "invalid") {
      return NextResponse.json(
        { success: false, message: "Format email tidak valid" },
        { status: 400 }
      );
    }
    if (emailIssue === "unsupported_domain") {
      return NextResponse.json(
        {
          success: false,
          message: "Gunakan email @gmail.com, @yahoo.com, atau @outlook.com saja",
        },
        { status: 400 }
      );
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return NextResponse.json(
        { success: false, message: "Konfirmasi password tidak cocok" },
        { status: 400 }
      );
    }

    // Check duplicate username / email
    const cleanUsername = username.trim();
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: cleanUsername, mode: "insensitive" } },
          { email: { equals: cleanEmail, mode: "insensitive" } },
        ],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "Username atau email sudah digunakan, silakan pilih data lain." },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

    // Auto-generate 16-char alphanumeric API Key
    const generatedApiKey = "smm_" + crypto.randomBytes(8).toString("hex");

    // Allocate MongoDB server node via rolling load balancer
    const { assignedNode } = await allocateRollingServerNode(selectedArea);

    // Create user in PostgreSQL
    const newUser = await prisma.user.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        name: name ? String(name).trim() : null,
        password: hashedPassword,
        level: "Member",
        balance: 0,
        api_key: generatedApiKey,
        server_area: assignedNode,
      },
    });

    // Send Welcome Email via Resend
    try {
      await sendRegistrationEmail({
        email: newUser.email,
        username: newUser.username,
        serverArea: newUser.server_area,
      });
    } catch (emailErr) {
      console.warn("Failed to dispatch registration email via Resend:", emailErr);
    }

    // Trigger Pusher notification
    try {
      const { pusherServer } = await import("@/lib/pusher");
      await pusherServer.trigger("private-admin-notifications", "user-registered", {
        username: newUser.username,
        email: newUser.email,
        server_area: newUser.server_area,
        created_at: newUser.create_at,
      });
    } catch (pusherErr) {
      console.warn("Failed to broadcast user-registered event to Pusher:", pusherErr);
    }

    // Generate token
    const token = await createSessionToken({
      id: newUser.id,
      uuid: newUser.uuid,
      username: newUser.username,
      email: newUser.email,
      level: newUser.level as "Admin" | "Member",
      server_area: newUser.server_area,
      mobile_session_version: newUser.mobile_session_version,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Akun berhasil dibuat! Selamat datang di aplikasi.",
        token,
        data: {
          id: newUser.id,
          uuid: newUser.uuid,
          username: newUser.username,
          email: newUser.email,
          name: newUser.name,
          level: newUser.level,
          balance: 0,
          server_area: newUser.server_area,
          api_key: newUser.api_key,
          create_at: newUser.create_at,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("POST /api/mobile/v1/auth/register error:", error);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan internal saat registrasi" },
      { status: 500 }
    );
  }
}
