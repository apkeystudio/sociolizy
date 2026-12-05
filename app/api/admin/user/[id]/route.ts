import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { invalidateCacheTag } from "@/lib/server-cache";
import { getDiscoveredRegions } from "@/lib/server-db";
import { validatePassword, PASSWORD_HASH_ROUNDS, readBoundedJson } from "@/lib/mobile-security";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        uuid: true,
        username: true,
        email: true,
        level: true,
        balance: true,
        api_key: true,
        server_area: true,
        create_at: true,
        update_at: true,
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "Pengguna tidak ditemukan" }, { status: 404 });
    }

    const regions = getDiscoveredRegions().map((r) => ({
      code: r.code,
      name: r.name,
      flag: r.flag,
    }));

    return NextResponse.json({ success: true, data: user, regions });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error server";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
    }

    const parsed = await readBoundedJson<Record<string, unknown>>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, message: "Invalid JSON request." }, { status: parsed.status });
    }
    const body = parsed.value;
    const { username, email, password, level, balance, server_area, server_region, regenerate_api_key } = body;

    const dataToUpdate: any = {};
    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim() || username.trim().length > 32) {
        return NextResponse.json({ success: false, message: "Invalid username." }, { status: 400 });
      }
      dataToUpdate.username = username.trim();
    }
    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim() || email.trim().length > 254) {
        return NextResponse.json({ success: false, message: "Invalid email." }, { status: 400 });
      }
      dataToUpdate.email = email.trim().toLowerCase();
    }
    if (level) dataToUpdate.level = level === "Admin" ? "Admin" : "Member";
    if (balance !== undefined) {
      const parsedBalance = Number(balance);
      if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
        return NextResponse.json({ success: false, message: "Invalid balance value." }, { status: 400 });
      }
      dataToUpdate.balance = parsedBalance;
    }
    if (server_area || server_region) {
      const areaInput = server_area || server_region;
      if (typeof areaInput !== "string" || areaInput.length > 32) {
        return NextResponse.json({ success: false, message: "Invalid server area." }, { status: 400 });
      }
      dataToUpdate.server_area = areaInput.toUpperCase().trim();
    }
    if (typeof password === "string" && password !== "") {
      const passwordIssue = validatePassword(password);
      if (passwordIssue) return NextResponse.json({ success: false, message: passwordIssue }, { status: 400 });
      dataToUpdate.password = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
    } else if (password !== undefined && password !== null && password !== "") {
      return NextResponse.json({ success: false, message: "Invalid password format." }, { status: 400 });
    }
    if (regenerate_api_key) {
      dataToUpdate.api_key = `smm_${crypto.randomBytes(16).toString("hex")}`;
    }
    if (level !== undefined || password) {
      dataToUpdate.mobile_session_version = { increment: 1 };
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        uuid: true,
        username: true,
        email: true,
        level: true,
        balance: true,
        api_key: true,
        server_area: true,
        create_at: true,
        update_at: true,
      },
    });

    invalidateCacheTag("users", "stats");

    return NextResponse.json({
      success: true,
      message: "Data pengguna berhasil diperbarui",
      data: updated,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memperbarui pengguna";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    invalidateCacheTag("users", "stats");

    return NextResponse.json({
      success: true,
      message: "Pengguna berhasil dihapus",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghapus pengguna";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
