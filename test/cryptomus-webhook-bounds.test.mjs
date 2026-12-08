import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("Cryptomus webhook bounds JSON body before signature verification", () => {
  const route = readFileSync("app/api/payment/cryptomus/webhook/route.ts", "utf8");
  assert.ok(route.includes("readBoundedJson<Record<string, unknown>>(request, 32 * 1024)"));
  assert.ok(route.indexOf("readBoundedJson<") < route.indexOf("verifyCryptomusWebhookSignature("));
  assert.ok(!route.includes("request.json()"));
});
