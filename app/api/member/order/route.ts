import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/auth";
import { submitOrderToProvider } from "@/lib/provider-api";
import { createOrderInMongo, getOrdersFromMongo } from "@/lib/mongodb";
import { sendOrderCreatedEmail } from "@/lib/resend";
import { isServiceRefillEligible } from "@/lib/refill-helper";

/**
 * Generate a unique invoice ID: INV-YYYYMMDD-XXXXX
 */
function generateInvoice(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `INV-${dateStr}-${rand}`;
}

/**
 * GET /api/member/order
 * Fetches member's order history directly from MongoDB in their region
 */
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("user_session")?.value;
    const session = await verifySessionToken(token);

    if (!session?.uuid) {
      return NextResponse.json(
        { success: false, message: "Sesi tidak valid atau telah berakhir" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10), 100);

    // Fetch user profile for latest balance & cluster region
    const user = await prisma.user.findUnique({
      where: { uuid: session.uuid },
      select: {
        id: true,
        uuid: true,
        username: true,
        balance: true,
        server_area: true,
      },
    });

    const userRegion = user?.server_area || "SG";

    // Query directly from target region's MongoDB database
    const orders = await getOrdersFromMongo(session.uuid, limit, userRegion);

    // Enrich orders with actual service refill capability
    const serviceIds = Array.from(new Set(orders.map((o) => String(o.service_id)).filter(Boolean)));
    const numericServiceIds = serviceIds.map((id) => parseInt(id, 10)).filter((n) => !isNaN(n));

    const matchedServices = serviceIds.length > 0
      ? await prisma.service.findMany({
          where: {
            OR: [
              { service_id: { in: serviceIds } },
              ...(numericServiceIds.length > 0 ? [{ id: { in: numericServiceIds } }] : []),
            ],
          },
          select: {
            id: true,
            service_id: true,
            service_name: true,
            desc: true,
          },
        })
      : [];

    const serviceMap = new Map<string, (typeof matchedServices)[0]>();
    matchedServices.forEach((s) => {
      serviceMap.set(String(s.service_id), s);
      serviceMap.set(String(s.id), s);
    });

    const enrichedOrders = orders.map((o) => {
      const svc = serviceMap.get(String(o.service_id));
      const hasRefill = svc ? isServiceRefillEligible(svc) : Boolean(o.refill);
      return {
        ...o,
        service_name: svc?.service_name || undefined,
        refill: hasRefill,
      };
    });

    return NextResponse.json({
      success: true,
      user: {
        balance: Number(user?.balance || 0),
        server_area: userRegion,
      },
      data: enrichedOrders,
    });
  } catch (error) {
    console.error("GET /api/member/order error:", error);
    const message = error instanceof Error ? error.message : "Gagal mengambil daftar pesanan";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/member/order
 * Automatically stores the order into the member's assigned region MongoDB database
 */
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("user_session")?.value;
    const session = await verifySessionToken(token);

    if (!session?.uuid) {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu untuk memesan." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      service_id,
      target,
      amount,
      refill = false,
      custom_comments,
    } = body;

    // 1. Basic validation
    if (!service_id) {
      return NextResponse.json(
        { success: false, message: "Layanan wajib dipilih." },
        { status: 400 }
      );
    }

    if (!target || typeof target !== "string" || !target.trim()) {
      return NextResponse.json(
        { success: false, message: "Target / URL / username wajib diisi." },
        { status: 400 }
      );
    }

    const orderQuantity = parseInt(String(amount), 10);
    if (isNaN(orderQuantity) || orderQuantity <= 0) {
      return NextResponse.json(
        { success: false, message: "Jumlah pemesanan harus berupa angka bulat positif." },
        { status: 400 }
      );
    }

    // 2. Fetch fresh user data from database (including server_area)
    const user = await prisma.user.findUnique({
      where: { uuid: session.uuid },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Akun pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    const userRegion = user.server_area || "SG";

    // 3. Find service with its provider
    const serviceNumericId = parseInt(String(service_id), 10);
    const service = await prisma.service.findFirst({
      where: isNaN(serviceNumericId)
        ? { service_id: String(service_id) }
        : { OR: [{ id: serviceNumericId }, { service_id: String(service_id) }] },
      include: {
        api_provider: true,
        category: true,
      },
    });

    if (!service) {
      return NextResponse.json(
        { success: false, message: "Layanan yang dipilih tidak ditemukan atau nonaktif." },
        { status: 404 }
      );
    }

    // 4. Validate quantity against service min & max
    if (service.min > 0 && orderQuantity < service.min) {
      return NextResponse.json(
        {
          success: false,
          message: `Jumlah pemesanan (${orderQuantity.toLocaleString()}) di bawah batas minimum layanan (${service.min.toLocaleString()}).`,
        },
        { status: 400 }
      );
    }

    if (service.max > 0 && orderQuantity > service.max) {
      return NextResponse.json(
        {
          success: false,
          message: `Jumlah pemesanan (${orderQuantity.toLocaleString()}) melebihi batas maksimum layanan (${service.max.toLocaleString()}).`,
        },
        { status: 400 }
      );
    }

    // 5. Calculate prices (USD)
    const rateSale = Number(service.rate_sale);
    const rateApi = Number(service.rate_api);
    const priceSale = Number(((orderQuantity / 1000) * rateSale).toFixed(4));
    const priceApi = Number(((orderQuantity / 1000) * rateApi).toFixed(4));

    if (
      !Number.isFinite(rateSale) ||
      !Number.isFinite(rateApi) ||
      rateSale < 0 ||
      rateApi < 0 ||
      !Number.isFinite(priceSale) ||
      !Number.isFinite(priceApi)
    ) {
      return NextResponse.json(
        { success: false, message: "Harga layanan tidak valid." },
        { status: 400 }
      );
    }

    // Check user balance
    const currentBalance = Number(user.balance);
    if (currentBalance < priceSale) {
      return NextResponse.json(
        {
          success: false,
          message: `Saldo tidak mencukupi. Diperlukan $${priceSale.toFixed(4)}, saldo saat ini $${currentBalance.toFixed(2)}.`,
          needed: priceSale,
          currentBalance,
        },
        { status: 400 }
      );
    }

    // 6. Generate Invoice
    const invoice = generateInvoice();

    // Reserve the funds atomically before any provider side effect.
    const reservation = await prisma.user.updateMany({
      where: { id: user.id, balance: { gte: priceSale } },
      data: { balance: { decrement: priceSale } },
    });
    if (reservation.count !== 1) {
      return NextResponse.json(
        { success: false, message: "Saldo tidak mencukupi." },
        { status: 400 }
      );
    }

    // 7. Process Order with Provider API (DOC-API.md) if provider exists
    let providerOrderId: string | null = null;
    let orderStatus = "Pending";

    if (service.api_provider && service.api_provider.url && service.api_provider.api_key) {
      const providerResult = await submitOrderToProvider({
        url: service.api_provider.url,
        apiKey: service.api_provider.api_key,
        serviceId: service.service_id,
        target: target.trim(),
        quantity: orderQuantity,
        customComments: custom_comments,
      });

      if (!providerResult.success) {
        await prisma.user.update({
          where: { id: user.id },
          data: { balance: { increment: priceSale } },
        });
        return NextResponse.json(
          {
            success: false,
            message: `Gagal membuat pesanan ke provider: ${providerResult.error || "Server provider menolak pesanan"}`,
            raw: providerResult.rawResponse,
          },
          { status: 400 }
        );
      }

      providerOrderId = providerResult.orderId ? String(providerResult.orderId) : null;
      orderStatus = "Processing";
    }

    // 8. Read the reserved balance for the response and notifications.
    const updatedUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

    // 9. Save order directly into the user's specific region MongoDB database!
    const newMongoOrder = await createOrderInMongo(
      {
        uuid_user: user.uuid,
        uuid_api_provider: service.api_provider?.uuid || null,
        service_id: service.service_id,
        invoice,
        order_id: providerOrderId,
        amount: orderQuantity,
        price_api: priceApi,
        price_sale: priceSale,
        target: target.trim(),
        remains: orderQuantity,
        start: 0,
        refill: isServiceRefillEligible(service),
        status: orderStatus,
        callback_url: user.callback_url || null,
      },
      userRegion
    );

    // Trigger realtime Pusher notifications for Admin & Member
    try {
      const { pusherServer } = await import("@/lib/pusher");
      const orderPayload = {
        id: newMongoOrder.id,
        invoice: newMongoOrder.invoice,
        order_id: newMongoOrder.order_id,
        username: user.username,
        service_name: service.service_name,
        target: newMongoOrder.target,
        amount: newMongoOrder.amount,
        price_sale: newMongoOrder.price_sale,
        status: newMongoOrder.status,
        server_area: userRegion,
        create_at: newMongoOrder.create_at,
      };

      // Notify Admin
      await pusherServer.trigger("private-admin-notifications", "order-created", orderPayload);
      await pusherServer.trigger("private-admin-orders", "new-order", orderPayload);

      // Notify Member
      await pusherServer.trigger(`private-member-${user.uuid}`, "order-created", {
        ...orderPayload,
        balance: Number(updatedUser.balance),
      });
      await pusherServer.trigger(`private-member-${user.uuid}`, "balance-updated", {
        balance: Number(updatedUser.balance),
      });
    } catch (pErr) {
      console.warn("[Pusher] Failed to broadcast order event:", pErr);
    }

    // Send Order Confirmation Email via Resend
    try {
      if (user.email) {
        await sendOrderCreatedEmail({
          email: user.email,
          username: user.username,
          invoice: newMongoOrder.invoice,
          orderId: newMongoOrder.order_id,
          serviceName: service.service_name,
          target: newMongoOrder.target,
          quantity: newMongoOrder.amount,
          price: newMongoOrder.price_sale,
          status: newMongoOrder.status,
          remainingBalance: Number(updatedUser.balance),
        });
      }
    } catch (emailErr) {
      console.warn("[Resend] Failed to send order confirmation email:", emailErr);
    }

    return NextResponse.json({
      success: true,
      message: `Pesanan berhasil dibuat di klaster region ${userRegion}!`,
      data: {
        id: newMongoOrder.id,
        invoice: newMongoOrder.invoice,
        order_id: newMongoOrder.order_id,
        uuid_api_provider: newMongoOrder.uuid_api_provider,
        server_area: userRegion,
        service_name: service.service_name,
        target: newMongoOrder.target,
        amount: newMongoOrder.amount,
        price_sale: newMongoOrder.price_sale,
        status: newMongoOrder.status,
        remaining_balance: Number(updatedUser.balance),
      },
    });
  } catch (error) {
    console.error("POST /api/member/order error:", error);
    const message = error instanceof Error ? error.message : "Terjadi kesalahan internal saat membuat pesanan.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
