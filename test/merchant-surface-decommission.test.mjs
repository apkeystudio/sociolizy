import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

test("Merchant portals and hosted checkout no longer register pages", () => {
  const removedPageRoutes = [
    "app/merchant/page.tsx",
    "app/merchant/accounts/page.tsx",
    "app/merchant/transactions/page.tsx",
    "app/merchant/websites/page.tsx",
    "app/merchant/withdraw/page.tsx",
    "app/merchant/docs/page.tsx",
    "app/admin/merchant/transactions/page.tsx",
    "app/admin/merchant/withdrawals/page.tsx",
    "app/admin/merchant/settings/page.tsx",
    "app/pay/[uuid]/page.tsx",
  ];

  assert.deepEqual(removedPageRoutes.filter(existsSync), []);
});

test("SMM and member Cryptomus entrypoints remain registered", () => {
  assert.equal(existsSync("app/api/v1/route.ts"), true);
  assert.equal(existsSync("app/api/member/payment/cryptomus/route.ts"), true);
});
