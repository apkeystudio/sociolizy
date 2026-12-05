import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("supported deposit pairs include defaults and reject unsupported networks", async () => {
  let validation;
  try {
    validation = await import("../lib/mobile-deposit-validation.ts");
  } catch (error) {
    assert.fail(`deposit validation helper is unavailable: ${error.message}`);
  }

  assert.equal(validation.isSupportedDepositPair("USDT", "tron"), true);
  assert.equal(validation.isSupportedDepositPair("usdt", "TRON"), true);
  assert.equal(validation.isSupportedDepositPair("BTC", "tron"), false);
  assert.equal(validation.isSupportedDepositPair("UNKNOWN", "tron"), false);
  assert.ok(validation.SUPPORTED_DEPOSIT_COINS.some(
    ({ coin, networks }) => coin === "USDT" && networks.includes("tron")
  ));
});

test("deposit routes share the supported-pair contract and validate before the gateway call", () => {
  const route = readFileSync("app/api/mobile/v1/deposit/route.ts", "utf8");

  assert.ok(
    /supported_coins:\s*SUPPORTED_DEPOSIT_COINS/.test(route),
    "GET should return the shared supported coin list"
  );
  const validationIndex = route.indexOf("isSupportedDepositPair(");
  const gatewayIndex = route.indexOf("createCryptomusInvoice(");
  assert.notEqual(validationIndex, -1);
  assert.ok(gatewayIndex > validationIndex, "validate the pair before calling Cryptomus");
});
