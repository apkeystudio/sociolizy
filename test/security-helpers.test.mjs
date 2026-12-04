import assert from "node:assert/strict";
import test from "node:test";

import {
  getSafeLoginRedirect,
  getOrderStatusPusherChannels,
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
