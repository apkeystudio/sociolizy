import assert from "node:assert/strict";
import test from "node:test";

import {
  getSafeLoginRedirect,
  getOrderStatusPusherChannels,
  canReuseMerchantPaymentSelection,
  isMerchantPaymentExpired,
  isUsableMerchantPaymentResult,
} from "../lib/security-helpers.ts";

test("login redirect rejects off-origin and encoded backslash targets", () => {
  assert.equal(getSafeLoginRedirect("/%5cevil.example", "Member"), "/member");
  assert.equal(getSafeLoginRedirect("/member%2fhistory", "Member"), "/member");
  assert.equal(getSafeLoginRedirect("/\\evil.example", "Member"), "/member");
  assert.equal(getSafeLoginRedirect("//evil.example", "Member"), "/member");
  assert.equal(getSafeLoginRedirect("https://evil.example", "Member"), "/member");
});

test("login redirect permits safe member paths and rejects admin paths for members", () => {
  assert.equal(getSafeLoginRedirect("/member/history/order", "Member"), "/member/history/order");
  assert.equal(getSafeLoginRedirect("/admin", "Member"), "/member");
  assert.equal(getSafeLoginRedirect("/admin", "Admin"), "/admin");
});

test("order status events use private member and admin channels", () => {
  assert.deepEqual(getOrderStatusPusherChannels("user-123"), [
    "private-member-user-123",
    "private-admin-orders",
    "private-admin-notifications",
  ]);
});

test("merchant payment selection is reused only for the same pair", () => {
  assert.equal(
    canReuseMerchantPaymentSelection({
      cryptomusOrderId: "provider-order",
      cryptoCurrency: "USDT",
      cryptoNetwork: "tron",
      payAddress: "T-address",
      paymentStatus: "PENDING",
    }, "USDT", "tron"),
    true
  );

  assert.equal(
    canReuseMerchantPaymentSelection({
      cryptomusOrderId: "provider-order",
      cryptoCurrency: "USDT",
      cryptoNetwork: "tron",
      payAddress: "T-address",
      paymentStatus: "FAILED",
    }, "USDT", "tron"),
    false
  );

  assert.equal(
    canReuseMerchantPaymentSelection({
      cryptomusOrderId: "provider-order",
      cryptoCurrency: "USDT",
      cryptoNetwork: "tron",
      payAddress: "T-address",
      paymentStatus: "PENDING",
    }, "BTC", "bitcoin"),
    false
  );
});

test("expired merchant payments are not usable after the deadline", () => {
  assert.equal(
    isMerchantPaymentExpired(new Date("2026-12-03T23:00:00Z"), new Date("2026-12-03T23:00:01Z")),
    true
  );
  assert.equal(
    isMerchantPaymentExpired(new Date("2026-12-03T23:00:00Z"), new Date("2026-12-03T22:59:59Z")),
    false
  );
  assert.equal(isMerchantPaymentExpired(null, new Date("2026-12-03T23:00:01Z")), false);
});

test("provider payment creation requires address and order identity", () => {
  assert.equal(
    isUsableMerchantPaymentResult({ cryptomusOrderId: "provider-123", payAddress: "T-address" }),
    true
  );
  assert.equal(
    isUsableMerchantPaymentResult({ cryptomusOrderId: "provider-123", payAddress: null }),
    false
  );
  assert.equal(
    isUsableMerchantPaymentResult({ cryptomusOrderId: "", payAddress: "T-address" }),
    false
  );
});
