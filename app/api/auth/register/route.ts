import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getDiscoveredRegions, getDiscoveredServers, getActiveClusterConfig } from "@/lib/server-db";
import { allocateRollingServerNode } from "@/lib/mongodb";
import { sendRegistrationEmail } from "@/lib/resend";
import { traceUserActivity, extractClientIp } from "@/lib/trace-logger";
import { getRegistrationEmailIssue } from "@/lib/registration-email";
import { readBoundedJson, validatePassword, PASSWORD_HASH_ROUNDS } from "@/lib/mobile-security";

/**
 * GET: Retrieve active cluster regions and server nodes detected in environment
 */
export async function GET() {
  try {
    const allConfigured = getDiscoveredServers().filter((s) => s.isConfigured);
    const regions = getDiscoveredRegions();

    return NextResponse.json({
      success: true,
      data: {
        defaultRegion: "AUTO",
        regions: [
          {
            code: "AUTO",
            name: "⚡ Automatic (Best Server Load Balancing)",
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
    console.error("GET /api/auth/register error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load server cluster regions." },
      { status: 500 }
    );
  }
}

/**
 * POST: Register new user with selected cluster region or auto-rolling rotation
 */
export async function POST(request: Request) {
  const startTime = Date.now();
  const ip = extractClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const parsed = await readBoundedJson<Record<string, unknown>>(request);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: parsed.status === 413 ? "Request body is too large." : "Invalid JSON request." },
        { status: parsed.status }
      );
    }
    const body = parsed.value;
    const { name, username, email, password, confirmPassword, server_area, server_region } = body;

    const areaInput = server_area || server_region || "AUTO";
    if (typeof areaInput !== "string" || areaInput.length > 32) {
      return NextResponse.json({ success: false, message: "Invalid server area." }, { status: 400 });
    }
    const selectedArea = areaInput.toUpperCase().trim();

    // Input validation
    if (!name || !username || !email || typeof password !== "string" || !password) {
      traceUserActivity({
        action: "AUTH_REGISTER",
        status: "FAILED",
        status_code: 400,
        username: typeof username === "string" ? username : typeof email === "string" ? email : null,
        ip,
        user_agent: userAgent,
        endpoint: "/api/auth/register",
        method: "POST",
        error_message: "All required fields must be filled.",
        latency_ms: Date.now() - startTime,
      });

      return NextResponse.json(
        { success: false, message: "All required fields must be filled (Name, Username, Email, Password)." },
        { status: 400 }
      );
    }

    const cleanName = String(name).trim();
    const cleanUsername = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    // 1. Strict Name Validation: Cannot be email and cannot contain symbols/special characters
    if (cleanName.includes("@") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanName)) {
      return NextResponse.json(
        { success: false, message: "Name cannot be an email address." },
        { status: 400 }
      );
    }

    const nameRegex = /^[a-zA-Z0-9\s]{2,50}$/;
    if (!nameRegex.test(cleanName)) {
      return NextResponse.json(
        { success: false, message: "Name can only contain letters, numbers, and spaces (2-50 characters, no symbols or special characters)." },
        { status: 400 }
      );
    }

    // 2. Strict Username Validation: Cannot be email and cannot contain symbols or spaces
    if (cleanUsername.includes("@") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanUsername)) {
      return NextResponse.json(
        { success: false, message: "Username cannot be an email address." },
        { status: 400 }
      );
    }

    const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
    if (!usernameRegex.test(cleanUsername)) {
      return NextResponse.json(
        { success: false, message: "Username can only contain letters, numbers, and underscores (3-30 characters, no email, spaces, or symbols)." },
        { status: 400 }
      );
    }

    const emailIssue = getRegistrationEmailIssue(cleanEmail);
    if (emailIssue === "invalid") {
      return NextResponse.json(
        { success: false, message: "Invalid email address format." },
        { status: 400 }
      );
    }
    if (emailIssue === "unsupported_domain") {
      return NextResponse.json(
        {
          success: false,
          message: "Only @gmail.com, @yahoo.com, and @outlook.com email addresses are allowed.",
        },
        { status: 400 }
      );
    }

    const passwordIssue = validatePassword(password);
    if (passwordIssue) {
      return NextResponse.json({ success: false, message: passwordIssue }, { status: 400 });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: "Passwords do not match." },
        { status: 400 }
      );
    }

    // Check existing username or email
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: cleanUsername, mode: "insensitive" } },
          { email: { equals: cleanEmail, mode: "insensitive" } },
        ],
      },
    });

    if (existingUser) {
      if (existingUser.username.toLowerCase() === cleanUsername.toLowerCase()) {
        return NextResponse.json(
          { success: false, message: "Username is already taken. Please choose another." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { success: false, message: "Email is already registered. Please log in or use another email." },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

    // Auto-generate unique API key
    const apiKey = `smm_${crypto.randomBytes(16).toString("hex")}`;

    // Allocate MongoDB server node
    const { assignedNode } = await allocateRollingServerNode(selectedArea);

    // Create user in PostgreSQL
    const newUser = await prisma.user.create({
      data: {
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        password: hashedPassword,
        balance: 0,
        level: "Member",
        api_key: apiKey,
        server_area: assignedNode,
      },
      select: {
        id: true,
        uuid: true,
        name: true,
        username: true,
        email: true,
        level: true,
        balance: true,
        server_area: true,
        create_at: true,
      },
    });

    // Trigger Pusher notification
    try {
      const { pusherServer } = await import("@/lib/pusher");
      await pusherServer.trigger("private-admin-notifications", "user-registered", {
        id: newUser.id,
        uuid: newUser.uuid,
        username: newUser.username,
        email: newUser.email,
        server_area: newUser.server_area,
        created_at: newUser.create_at,
      });
    } catch (pErr) {
      console.warn("Pusher user-registered trigger warning:", pErr);
    }

    // Send Welcome Email via Resend
    try {
      await sendRegistrationEmail({
        email: newUser.email,
        username: newUser.username,
        serverArea: newUser.server_area,
      });
    } catch (emailErr) {
      console.warn("[Resend] Failed to send registration email:", emailErr);
    }

    return NextResponse.json({
      success: true,
      message: "Account created successfully! Please sign in.",
      data: newUser,
    });
  } catch (error) {
    console.error("Register Error:", error);
    const message = error instanceof Error ? error.message : "An internal server error occurred.";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
