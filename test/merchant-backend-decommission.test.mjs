import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("Merchant API and gateway handlers are no longer registered", () => {
  const removedRoutes = [
    "app/api/merchant/accounts/route.ts",
    "app/api/merchant/transactions/route.ts",
    "app/api/merchant/wallet/route.ts",
    "app/api/merchant/websites/route.ts",
    "app/api/merchant/withdraw/route.ts",
    "app/api/admin/merchant/settings/route.ts",
    "app/api/admin/merchant/transactions/route.ts",
    "app/api/admin/merchant/withdrawals/route.ts",
    "app/api/v1/gateway/services/route.ts",
    "app/api/v1/gateway/invoices/create/route.ts",
    "app/api/v1/gateway/invoices/[id]/route.ts",
    "app/api/pay/[uuid]/select-coin/route.ts",
    "app/api/pay/[uuid]/status/route.ts",
    "app/api/gateway/cryptomus/webhook/route.ts",
    "app/api/gateway/cryptomus/payout-webhook/route.ts",
    "lib/merchant-gateway.ts",
  ];

  assert.deepEqual(removedRoutes.filter(existsSync), []);
});

test("Member Cryptomus payments and the SMM API remain registered", () => {
  const preservedRoutes = [
    "app/api/v1/route.ts",
    "app/api/member/payment/cryptomus/route.ts",
    "app/api/member/payment/cryptomus/sync/route.ts",
    "app/api/payment/cryptomus/webhook/route.ts",
  ];

  assert.deepEqual(preservedRoutes.filter((path) => !existsSync(path)), []);
});

test("Member navigation, admin reports, and public metadata omit the Merchant feature", () => {
  const files = [
    "app/member/layouts/header.tsx",
    "app/admin/report/page.tsx",
    "app/api/admin/report/route.ts",
    "app/layout.tsx",
  ];

  for (const path of files) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /merchant/i, `${path} still references Merchant`);
  }
});
