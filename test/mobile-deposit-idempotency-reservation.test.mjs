import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("deposit idempotency reservation is unique per account/key and precedes provider call", () => {
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  const route = readFileSync("app/api/mobile/v1/deposit/route.ts", "utf8");
  assert.match(schema, /model MobileDepositIdempotency[\s\S]*@@unique\(\[user_id, idempotency_key\]\)/);
  const reserveIndex = route.indexOf("mobileDepositIdempotency.create(");
  const providerIndex = route.indexOf("createCryptomusInvoice(");
  assert.ok(reserveIndex >= 0 && providerIndex > reserveIndex);
  assert.match(route, /idempotent_replay/);
  assert.match(route, /status:\s*409/);
});
