import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/auth";
import { getTicketById } from "@/lib/ticket-db";
import { pusherServer } from "@/lib/pusher";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const configuredBaseUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
    if (origin && configuredBaseUrl && new URL(origin).origin !== new URL(configuredBaseUrl).origin) {
      return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
    }
    if (process.env.NODE_ENV === "production" && (!origin || !configuredBaseUrl)) {
      return NextResponse.json({ error: "Realtime origin is not configured" }, { status: 403 });
    }

    const form = await request.formData();
    const socketId = String(form.get("socket_id") || "");
    const channelName = String(form.get("channel_name") || "");
    if (!/^\d+\.\d+$/.test(socketId) || !channelName.startsWith("private-")) {
      return NextResponse.json({ error: "Invalid channel authorization request" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const session = await verifySessionToken(cookieStore.get("user_session")?.value);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const currentUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: { uuid: true, level: true, server_area: true, mobile_session_version: true },
    });
    if (
      !currentUser ||
      currentUser.uuid !== session.uuid ||
      session.mobile_session_version !== currentUser.mobile_session_version
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdminChannel = [
      "private-admin-notifications",
      "private-admin-orders",
      "private-admin-deposits",
      "private-admin-tickets",
    ].includes(channelName);
    let allowed = isAdminChannel && currentUser.level === "Admin";

    const memberPrefix = "private-member-";
    if (channelName.startsWith(memberPrefix)) {
      allowed = channelName === `${memberPrefix}${currentUser.uuid}`;
    }

    const ticketPrefix = "private-ticket-";
    if (channelName.startsWith(ticketPrefix)) {
      const ticketId = channelName.slice(ticketPrefix.length);
      if (currentUser.level === "Admin") {
        allowed = true;
      } else {
        const ticket = await getTicketById(ticketId, currentUser.server_area, currentUser.uuid);
        allowed = ticket?.user_uuid === currentUser.uuid;
      }
    }

    if (!allowed) return NextResponse.json({ error: "Forbidden channel" }, { status: 403 });
    return NextResponse.json(pusherServer.authorizeChannel(socketId, channelName));
  } catch (error) {
    console.error("Pusher channel authorization failed", error);
    return NextResponse.json({ error: "Channel authorization failed" }, { status: 500 });
  }
}
