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

test("default coin network and HTTPS callback URL resolution handle production configs", async () => {
  const validation = await import("../lib/mobile-deposit-validation.ts");

  assert.equal(validation.getDefaultNetworkForCoin("btc"), "btc");
  assert.equal(validation.getDefaultNetworkForCoin("USDT"), "tron");
  assert.equal(validation.getDefaultNetworkForCoin("UNKNOWN"), null);

  assert.equal(
    validation.resolveCryptomusCallbackUrls({
      env: { APP_URL: "http://localhost:3000" },
      orderId: "DEP-20261207-123456",
    }),
    null
  );

  assert.deepEqual(
    validation.resolveCryptomusCallbackUrls({
      env: { VERCEL_PROJECT_PRODUCTION_URL: "www.sociolizy.com" },
      orderId: "DEP-20261207-123456",
    }),
    {
      origin: "https://www.sociolizy.com",
      urlCallback: "https://www.sociolizy.com/api/payment/cryptomus/webhook",
      urlReturn: "https://www.sociolizy.com/member/history/deposit/DEP-20261207-123456",
    }
  );

  assert.deepEqual(
    validation.resolveCryptomusCallbackUrls({
      env: {},
      webhookUrl: "https://api.sociolizy.com/api/payment/cryptomus/webhook",
      returnUrl: "https://www.sociolizy.com/member/history/deposit",
      orderId: "DEP-20261207-123456",
    }),
    {
      origin: "https://api.sociolizy.com",
      urlCallback: "https://api.sociolizy.com/api/payment/cryptomus/webhook",
      urlReturn: "https://www.sociolizy.com/member/history/deposit/DEP-20261207-123456",
    }
  );
});

test("raw deposit details and merge preserve address, network, expiration, and idempotency key", async () => {
  const validation = await import("../lib/mobile-deposit-validation.ts");

  const created = new Date("2026-12-07T00:00:00.000Z");
  const initialRaw = JSON.stringify({
    address: "TAbCdEfGhIjKlMnOpQrStUvWxYz123456",
    network: "tron",
    expired_at: 1796605200,
    provider_invoice_url: "https://pay.cryptomus.com/pay/test",
    source: "mobile_v1",
    idempotency_key: "req-12345678",
  });

  const merged = validation.mergeDepositRawResponse(initialRaw, {
    payment_status: "check",
    payment_amount: "0.00000000",
  });

  assert.equal(merged.address, "TAbCdEfGhIjKlMnOpQrStUvWxYz123456");
  assert.equal(merged.network, "tron");
  assert.equal(merged.expired_at, 1796605200);
  assert.equal(merged.source, "mobile_v1");
  assert.equal(merged.idempotency_key, "req-12345678");

  const parsed = validation.parseDepositRawDetails(
    JSON.stringify(merged),
    created,
    new Date("2026-12-07T00:10:00.000Z").getTime()
  );
  assert.equal(parsed.address, "TAbCdEfGhIjKlMnOpQrStUvWxYz123456");
  assert.equal(parsed.network, "tron");
  assert.equal(parsed.idempotency_key, "req-12345678");
  assert.equal(parsed.is_expired, false);

  const expiredParsed = validation.parseDepositRawDetails(
    JSON.stringify({}),
    created,
    new Date("2026-12-07T02:00:00.000Z").getTime()
  );
  assert.equal(expiredParsed.expires_at, "2026-12-07T01:00:00.000Z");
  assert.equal(expiredParsed.is_expired, true);
});

test("deposit sync routes preserve raw metadata and guard zero cryptoAmount", () => {
  const detailRoute = readFileSync("app/api/mobile/v1/deposit/[order_id]/route.ts", "utf8");
  const syncRoute = readFileSync("app/api/mobile/v1/deposit/sync/route.ts", "utf8");

  for (const source of [detailRoute, syncRoute]) {
    assert.ok(source.includes("mergeDepositRawResponse("), "should merge raw_response on sync");
    assert.ok(
      source.includes("info.cryptoAmount && info.cryptoAmount > 0"),
      "should never overwrite crypto_amount with 0"
    );
  }
  assert.ok(detailRoute.includes("export async function DELETE("), "detail route should support canceling unpaid invoices");
});

test("in-app deposit builder generates QR data URL, network labels, countdown, and UI flags", async () => {
  const validation = await import("../lib/mobile-deposit-validation.ts");

  assert.equal(validation.getNetworkLabel("tron"), "Tron (TRC-20)");
  assert.equal(validation.getNetworkLabel("bsc"), "BNB Smart Chain (BEP-20)");

  const nowMs = new Date("2026-12-07T00:15:00.000Z").getTime();
  const created = new Date("2026-12-07T00:00:00.000Z");
  const built = await validation.buildMobileDepositInvoiceData(
    {
      id: 42,
      order_id: "DEP-20261207-482910",
      amount: 25,
      currency: "USD",
      crypto_amount: 25.05,
      crypto_currency: "USDT",
      payment_status: "pending",
      txid: null,
      invoice_url: "https://pay.cryptomus.com/pay/test",
      raw_response: JSON.stringify({
        address: "TAbCdEfGhIjKlMnOpQrStUvWxYz123456",
        network: "tron",
        expired_at: Math.floor(new Date("2026-12-07T01:00:00.000Z").getTime() / 1000),
      }),
      create_at: created,
    },
    nowMs
  );

  assert.equal(built.payment_mode, "in_app");
  assert.equal(built.network_label, "Tron (TRC-20)");
  assert.equal(built.qr_payload, "TAbCdEfGhIjKlMnOpQrStUvWxYz123456");
  assert.ok(typeof built.qr_code === "string" && built.qr_code.startsWith("data:image/png;base64,"));
  assert.equal(built.expires_in_seconds, 2700);
  assert.equal(built.can_cancel, true);
  assert.equal(built.is_paid, false);
  assert.equal(built.is_expired, false);
  assert.equal(built.is_final, false);

  const confirming = validation.getDepositUiStatus("confirm_check", false);
  assert.equal(confirming.can_cancel, false);
  assert.equal(confirming.is_final, false);

  const paid = validation.getDepositUiStatus("paid", false);
  assert.equal(paid.is_paid, true);
  assert.equal(paid.is_final, true);
  assert.equal(paid.can_cancel, false);
});
