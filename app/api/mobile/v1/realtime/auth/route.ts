import { NextResponse, connection } from "next/server";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { getTicketById } from "@/lib/ticket-db";
import { pusherServer } from "@/lib/pusher";
import {
  checkMobileRateLimits,
  rateLimitResponse,
  NO_STORE_HEADERS,
} from "@/lib/mobile-security";

const ADMIN_CHANNELS = new Set([
  "private-admin-notifications",
  "private-admin-orders",
  "private-admin-deposits",
  "private-admin-tickets",
]);

async function parsePusherAuthParams(request: Request): Promise<{
  socketId: string;
  channelName: string;
} | null> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > 8192) {
    return null;
  }
  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  try {
    if (contentType.includes("application/json")) {
      const json = await request.json();
      if (!json || typeof json !== "object") return null;
      return {
        socketId: typeof json.socket_id === "string" ? json.socket_id.trim() : "",
        channelName: typeof json.channel_name === "string" ? json.channel_name.trim() : "",
      };
    }

    if (
      contentType.includes("multipart/form-data") ||
      contentType.includes("application/x-www-form-urlencoded")
    ) {
      const form = await request.formData();
      return {
        socketId: String(form.get("socket_id") || "").trim(),
        channelName: String(form.get("channel_name") || "").trim(),
      };
    }

    const rawText = await request.text();
    if (rawText.startsWith("{")) {
      const json = JSON.parse(rawText);
      return {
        socketId: typeof json?.socket_id === "string" ? json.socket_id.trim() : "",
        channelName: typeof json?.channel_name === "string" ? json.channel_name.trim() : "",
      };
    }
    const urlParams = new URLSearchParams(rawText);
    return {
      socketId: (urlParams.get("socket_id") || "").trim(),
      channelName: (urlParams.get("channel_name") || "").trim(),
    };
  } catch {
    return null;
  }
}

/**
 * POST /api/mobile/v1/realtime/auth
 * Mengotorisasi subscription Pusher private channel untuk aplikasi mobile
 * menggunakan x-api-app + Authorization: Bearer <token>.
 */
export async function POST(request: Request) {
  await connection();

  try {
    const auth = await authenticateMobileUser(request);
    if (!auth.valid) {
      return auth.errorResponse!;
    }

    const { user } = auth;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const authLimit = await checkMobileRateLimits(request, [
      { scope: "mobile-realtime-auth", subject: user.uuid, limit: 60, windowSeconds: 60 },
    ]);
    const authLimitRes = rateLimitResponse(authLimit);
    if (authLimitRes) return authLimitRes;

    const params = await parsePusherAuthParams(request);
    if (!params) {
      return NextResponse.json({ error: "Invalid authorization payload" }, { status: 400 });
    }

    const { socketId, channelName } = params;

    if (!/^\d+\.\d+$/.test(socketId) || !channelName.startsWith("private-") || channelName.length > 128) {
      return NextResponse.json(
        { error: "Invalid socket_id or private channel_name" },
        { status: 400 }
      );
    }

    let allowed = false;

    if (ADMIN_CHANNELS.has(channelName)) {
      allowed = user.level === "Admin";
    } else if (channelName.startsWith("private-member-")) {
      allowed = channelName === `private-member-${user.uuid}`;
    } else if (channelName.startsWith("private-ticket-")) {
      const ticketId = channelName.slice("private-ticket-".length);
      if (ticketId) {
        if (user.level === "Admin") {
          allowed = true;
        } else {
          const ticket = await getTicketById(ticketId, user.server_area, user.uuid);
          allowed = ticket?.user_uuid === user.uuid;
        }
      }
    }

    if (!allowed) {
      return NextResponse.json({ error: "Forbidden channel" }, { status: 403 });
    }

    const authResponse = pusherServer.authorizeChannel(socketId, channelName);
    return NextResponse.json(authResponse, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("POST /api/mobile/v1/realtime/auth error:", error);
    return NextResponse.json(
      { error: "Channel authorization failed" },
      { status: 500 }
    );
  }
}
