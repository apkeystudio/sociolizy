import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("mobile order is durably written before any provider side effect", () => {
  const route = readFileSync("app/api/mobile/v1/order/route.ts", "utf8");
  const persistIndex = route.indexOf("createOrderInMongo(", route.indexOf("export async function POST"));
  const providerIndex = route.indexOf("submitOrderToProvider(", route.indexOf("export async function POST"));
  assert.ok(persistIndex >= 0 && providerIndex > persistIndex);
  const mongoFailure = route.slice(persistIndex, providerIndex);
  assert.match(mongoFailure, /balance: \{ increment: priceSale \}/);
  assert.match(mongoFailure, /failed before provider submission/);
});
