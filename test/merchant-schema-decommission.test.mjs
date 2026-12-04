import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("Prisma schema omits Merchant models", () => {
  const modelNames = [
    "MerchantWallet",
    "MerchantWithdrawalSetting",
    "MerchantAccount",
    "MerchantWebsite",
    "MerchantTransaction",
    "MerchantWithdrawal",
    "MerchantGatewaySetting",
  ];
  const schema = readFileSync("prisma/schema.prisma", "utf8");

  for (const modelName of modelNames) {
    assert.doesNotMatch(schema, new RegExp(`\\b${modelName}\\b`), `schema still references ${modelName}`);
  }
  assert.match(schema, /model CryptomusSetting\s*\{[\s\S]*?merchant_id\s+String\?/);
  assert.match(schema, /model CryptomusTransaction\s*\{[\s\S]*?merchant_id\s+String\?/);
});

test("Prisma removal migration drops only Merchant tables", () => {
  const migrationPath = "prisma/migrations/20261204081620_remove_merchant_gateway/migration.sql";
  assert.equal(existsSync(migrationPath), true, "Merchant removal migration is missing");
  const migration = readFileSync(migrationPath, "utf8");

  assert.deepEqual(migration.trim().split(/\r?\n/), [
    'DROP TABLE IF EXISTS "merchant_transaction";',
    'DROP TABLE IF EXISTS "merchant_website";',
    'DROP TABLE IF EXISTS "merchant_withdrawal";',
    'DROP TABLE IF EXISTS "merchant_account";',
    'DROP TABLE IF EXISTS "merchant_wallet";',
    'DROP TABLE IF EXISTS "merchant_withdrawal_setting";',
    'DROP TABLE IF EXISTS "merchant_gateway_setting";',
  ]);
});
