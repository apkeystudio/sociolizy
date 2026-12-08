import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  calculateReadingTime,
  generateSlug,
  getCategoryBadgeClass,
  stripMarkdown,
} from "../lib/blog-utils.ts";
import { isCryptomusEditDisabled } from "../lib/cryptomus-status.ts";
import { isServiceRefillEligible } from "../lib/refill-helper.ts";
import { getRegistrationEmailIssue } from "../lib/registration-email.ts";
import {
  calculateOrderRefund,
  normalizeOrderStatus,
  submitOrderToProvider,
} from "../lib/provider-api.ts";

test("blog utilities produce safe slugs and readable snippets", () => {
  assert.equal(generateSlug("  Promo & Harga_50%  "), "promo-harga-50");
  assert.equal(stripMarkdown("# Title\n\n**Bold** [link](https://example.com)"), "Title Bold link");
  assert.equal(calculateReadingTime("one two three"), 1);
  assert.match(getCategoryBadgeClass("missing"), /bg-emerald-50/);
});

test("business status helpers distinguish editable and final states", () => {
  assert.equal(isCryptomusEditDisabled(" PAID "), true);
  assert.equal(isCryptomusEditDisabled("pending"), false);
  assert.equal(isServiceRefillEligible({ service_name: "Instagram R30D" }), true);
  assert.equal(isServiceRefillEligible({ service_name: "No refill guarantee" }), false);
  assert.equal(getRegistrationEmailIssue(" USER@GMAIL.COM "), null);
  assert.equal(getRegistrationEmailIssue("user@example.org"), "unsupported_domain");
});

test("order status normalization and refunds are idempotent", () => {
  assert.equal(normalizeOrderStatus("provider_partial"), "Partial");

  const first = calculateOrderRefund(
    { amount: 100, price_sale: 20 },
    "partial",
    25,
  );
  assert.equal(first.refundAmount, 5);
  assert.equal(first.completedQuantity, 75);

  const second = calculateOrderRefund(
    { amount: 100, price_sale: 20, refund_amount: 5 },
    "partial",
    25,
  );
  assert.equal(second.shouldRefund, false);
  assert.equal(second.refundAmount, 0);
});

test("provider order submission sends the documented payload and parses the order id", async () => {
  const originalFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (_url, init) => {
    request = init;
    return new Response(JSON.stringify({ order: "12345" }), { status: 200 });
  };

  try {
    const result = await submitOrderToProvider({
      url: "https://provider.test/api",
      apiKey: " secret ",
      serviceId: 7,
      target: " https://example.test/post ",
      quantity: 10,
    });

    assert.deepEqual(result, {
      success: true,
      orderId: "12345",
      rawResponse: { order: "12345" },
    });
    assert.equal(request.method, "POST");
    assert.equal(request.body instanceof FormData, true);
    assert.equal(request.body.get("key"), "secret");
    assert.equal(request.body.get("action"), "add");
    assert.equal(request.body.get("service"), "7");
    assert.equal(request.body.get("link"), "https://example.test/post");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("provider transport failure is uncertain and does not retry order creation", async () => {
  const originalFetch = globalThis.fetch;
  let attempts = 0;
  globalThis.fetch = async () => {
    attempts += 1;
    throw new Error("connection reset");
  };

  try {
    const result = await submitOrderToProvider({
      url: "https://provider.test/api",
      apiKey: "secret",
      serviceId: 7,
      target: "https://example.test/post",
      quantity: 10,
    });

    assert.equal(attempts, 1);
    assert.equal(result.success, false);
    assert.equal(result.uncertain, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("blog search API opts out of static prerendering before reading query parameters", () => {
  const source = readFileSync("app/api/blog/route.ts", "utf8");
  assert.match(source, /import \{[^}]*connection[^}]*\} from ["']next\/server["'];/);
  assert.match(source, /await connection\(\);/);
});
