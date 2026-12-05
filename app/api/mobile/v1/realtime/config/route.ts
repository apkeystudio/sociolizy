import { NextResponse, connection } from "next/server";
import { authenticateMobileUser } from "@/lib/mobile-auth";
import { NO_STORE_HEADERS } from "@/lib/mobile-security";

/**
 * GET /api/mobile/v1/realtime/config
 * Mengembalikan konfigurasi publik Pusher Channels & nama channel privat milik pengguna
 * agar aplikasi mobile dapat menerima notifikasi/toast/alert secara realtime.
 */
export async function GET(request: Request) {
  await connection();

  try {
    const auth = await authenticateMobileUser(request);
    if (!auth.valid) {
      return auth.errorResponse!;
    }

    const { user } = auth;
    if (!user) {
      return NextResponse.json({ success: false, message: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || process.env.NEXT_PUSHER_KEY || "";
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || process.env.NEXT_PUSHER_CLUSTER || "";

    if (!pusherKey || !pusherCluster) {
      return NextResponse.json(
        { success: false, message: "Konfigurasi Pusher realtime belum tersedia di server." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          provider: "pusher",
          key: pusherKey,
          cluster: pusherCluster,
          force_tls: true,
          auth_endpoint: "/api/mobile/v1/realtime/auth",
          channels: {
            member: `private-member-${user.uuid}`,
            ticket_prefix: "private-ticket-",
          },
          events: {
            member: [
              "deposit-created",
              "deposit-status-updated",
              "order-created",
              "order-status-updated",
              "balance-updated",
              "refill-created",
              "ticket-created",
              "ticket-updated",
            ],
            ticket: ["new-message", "status-changed"],
          },
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/mobile/v1/realtime/config error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memuat konfigurasi realtime." },
      { status: 500 }
    );
  }
}
