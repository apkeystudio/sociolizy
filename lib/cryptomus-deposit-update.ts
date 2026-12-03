import { prisma } from "@/lib/prisma";

const PAID_STATUSES = new Set(["paid", "paid_over"]);
const ACCEPTED_STATUSES = new Set([
  "check", "confirm_check", "process", "paid", "paid_over", "wrong_amount",
  "cancel", "system_fail", "fail", "failed", "expired",
]);
const FINAL_STATUSES = new Set([
  "paid", "paid_over", "cancel", "canceled", "cancelled", "system_fail",
  "fail", "failed", "expired", "wrong_amount",
]);

export type CryptomusDepositUpdate = {
  transactionId: number;
  status: string;
  txid?: string | null;
  cryptoAmount?: string | number | null;
  cryptoCurrency?: string | null;
  rawResponse?: unknown;
  creditAmount?: number;
};

/**
 * Apply a gateway-verified status update once. The status compare-and-set and
 * balance increment share one database transaction, so concurrent callbacks
 * cannot credit the same invoice more than once.
 */
export async function applyCryptomusDepositUpdate(input: CryptomusDepositUpdate) {
  const status = input.status.trim().toLowerCase();
  if (!ACCEPTED_STATUSES.has(status)) throw new Error("Unsupported Cryptomus payment status");

  return prisma.$transaction(async (db) => {
    const current = await db.cryptomusTransaction.findUnique({
      where: { id: input.transactionId },
    });

    if (!current) return { transaction: null, user: null, credited: false };

    const currentStatus = current.payment_status.toLowerCase();
    const currentIsPaid = PAID_STATUSES.has(currentStatus);
    const shouldCredit = PAID_STATUSES.has(status) && !currentIsPaid;

    if (shouldCredit && current.user_id && (!Number.isFinite(input.creditAmount) || (input.creditAmount ?? 0) <= 0)) {
      throw new Error("Invalid verified deposit amount");
    }

    if (currentIsPaid || (FINAL_STATUSES.has(currentStatus) && !PAID_STATUSES.has(status))) {
      const user = current.user_id
        ? await db.user.findUnique({
            where: { id: current.user_id },
            select: { uuid: true, username: true, email: true, balance: true },
          })
        : null;
      return { transaction: current, user, credited: false };
    }

    const changed = await db.cryptomusTransaction.updateMany({
      where: { id: current.id, payment_status: current.payment_status },
      data: {
        payment_status: status,
        txid: input.txid || current.txid,
        crypto_amount: input.cryptoAmount != null ? String(input.cryptoAmount) : current.crypto_amount,
        crypto_currency: input.cryptoCurrency || current.crypto_currency,
        raw_response: input.rawResponse === undefined ? current.raw_response : JSON.stringify(input.rawResponse),
      },
    });

    if (changed.count !== 1) {
      const latest = await db.cryptomusTransaction.findUnique({
        where: { id: current.id },
      });
      const user = latest?.user_id
        ? await db.user.findUnique({
            where: { id: latest.user_id },
            select: { uuid: true, username: true, email: true, balance: true },
          })
        : null;
      return { transaction: latest, user, credited: false };
    }

    let user = current.user_id
      ? await db.user.findUnique({
          where: { id: current.user_id },
          select: { uuid: true, username: true, email: true, balance: true },
        })
      : null;

    if (shouldCredit && current.user_id) {
      user = await db.user.update({
        where: { id: current.user_id },
        data: { balance: { increment: input.creditAmount! } },
        select: { uuid: true, username: true, email: true, balance: true },
      });
    }

    const transaction = await db.cryptomusTransaction.findUnique({
      where: { id: current.id },
    });
    return { transaction, user, credited: shouldCredit && Boolean(current.user_id) };
  });
}
