# Merchant Feature Decommission Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the Merchant payment gateway and its stored data without affecting member Cryptomus deposits, the SMM API, or unrelated features.

**Architecture:** Delete Merchant-only user/admin surfaces, routes, checkout, gateway webhooks, and support code. Remove Merchant-specific admin metrics and logging. Remove the Merchant Prisma models and relations, regenerate the Prisma client, and add a PostgreSQL migration that drops only Merchant tables.

**Tech Stack:** Next.js 16.4.6, TypeScript, Prisma 7, PostgreSQL, MongoDB trace logging.

**Spec:** `docs/superpowers/specs/2026-12-04-merchant-decommission-design.md`

## Global Constraints

- Preserve Cryptomus settings and transactions used for member deposits, including the Cryptomus merchant ID and payment credentials.
- Stop generating and exposing Merchant trace logs, but retain existing MongoDB trace documents for audit history.
- Do not change member deposits, the SMM API, or unrelated admin dashboards and logging.
- Remove only Merchant-specific database models/tables: `MerchantWallet`, `MerchantWithdrawalSetting`, `MerchantAccount`, `MerchantWebsite`, `MerchantTransaction`, `MerchantWithdrawal`, and `MerchantGatewaySetting`.
- Add a focused SQL migration that drops the Merchant tables in foreign-key-safe order; do not run it against a live or configured database during implementation.

## Review Focus

- Member Cryptomus deposits must keep their settings, routes, and transaction models. Test: inspect the final diff and confirm `app/api/member/payment/cryptomus/**`, `CryptomusSetting`, and `CryptomusTransaction` remain unchanged.
- The SMM API at `/api/v1` must remain available while `/api/v1/gateway` is removed. Test: confirm `app/api/v1/route.ts` remains and the Merchant gateway route files are deleted.
- Member/admin authorization must remain unchanged outside Merchant paths. Test: inspect the `proxy.ts` diff; only Merchant-specific route protection and matchers may be removed.
- Admin order/deposit analytics and non-Merchant trace logging must remain available. Test: run the admin page/API build and confirm order/deposit and user/SMM/mobile fields remain in their contracts.
- The SQL migration must remove only the seven Merchant tables and preserve Cryptomus tables. Test: inspect the exact `DROP TABLE` statements and run Prisma validation without applying the migration.

---

### Task 1: Remove Merchant User/Admin Surfaces and Documentation

**Files:**
- Delete: `app/merchant/**`
- Delete: `app/admin/merchant/**`
- Delete: `app/pay/[uuid]/**`
- Modify: `app/admin/layouts/sidebar.tsx`
- Modify: `app/admin/page.tsx`
- Modify: `app/admin/log/page.tsx`
- Modify: `app/api/admin/log/route.ts`
- Modify: `lib/trace-logger.ts`
- Modify: `app/llms.txt/route.ts`
- Modify: `app/llms-full.txt/route.ts`

**Interfaces:**
- Consumes: Current Merchant portal, admin navigation, admin analytics/logging, and generated public LLM documentation.
- Produces: No Merchant pages or navigation; admin charts/logs and public descriptions contain no Merchant feature. Member, order, deposit, SMM, and mobile views remain.

- [ ] **Step 1: Delete the Merchant portal, admin pages, and hosted checkout UI**

Before editing Next.js files, read the relevant current guides under `node_modules/next/dist/docs/`. Remove the listed page directories, including all their nested files.

- [ ] **Step 2: Remove Merchant navigation and dashboard/logging UI**

Delete the Merchant sidebar section and unused imports. Remove Merchant chart series, summary cards, fields, labels, and tooltip totals from `app/admin/page.tsx`. Remove Merchant log type/filter/cards and its accepted query type from the admin log page and API; remove `traceMerchantApi`, the `merchant` trace type, and Merchant trace counts from `lib/trace-logger.ts`. Preserve other series, filters, counts, and existing MongoDB trace documents.

- [ ] **Step 3: Remove Merchant claims and API documentation from LLM routes**

Update the generated content in both routes so it describes only platform capabilities that remain. Remove Merchant Gateway, checkout, withdrawal, and Merchant endpoint references; retain SMM API and member crypto deposit descriptions.

- [ ] **Step 4: Verify the user-facing removal**

Run: `npx eslint app/admin/layouts/sidebar.tsx app/admin/page.tsx app/admin/log/page.tsx app/api/admin/log/route.ts lib/trace-logger.ts app/llms.txt/route.ts app/llms-full.txt/route.ts`

Expected: no lint errors. Confirm the deleted directories are absent and `rg -n 'merchant|Merchant|MERCHANT'` over the modified presentation/logging/documentation files finds no Merchant feature references. Inspect the diff to confirm existing MongoDB trace documents are not deleted or purged.

- [ ] **Step 5: Commit the task**

```bash
git add -A -- app/merchant app/admin/merchant app/pay/'[uuid]' app/admin/layouts/sidebar.tsx app/admin/page.tsx app/admin/log/page.tsx app/api/admin/log/route.ts lib/trace-logger.ts app/llms.txt/route.ts app/llms-full.txt/route.ts
git commit -m "Remove Merchant interface and documentation" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 2: Remove Merchant Runtime and Backend Routes

**Files:**
- Delete: `app/api/merchant/**`
- Delete: `app/api/admin/merchant/**`
- Delete: `app/api/v1/gateway/**`
- Delete: `app/api/pay/[uuid]/**`
- Delete: `app/api/gateway/cryptomus/webhook/route.ts`
- Delete: `app/api/gateway/cryptomus/payout-webhook/route.ts`
- Delete: `lib/merchant-gateway.ts`
- Modify: `lib/security-helpers.ts`
- Modify: `test/security-helpers.test.mjs`
- Modify: `proxy.ts`
- Modify: `app/api/admin/stats/route.ts`

**Interfaces:**
- Consumes: Task 1 has removed all Merchant clients and admin views.
- Produces: No Merchant API, checkout lifecycle, payout/payment webhook, or Merchant statistic. Member authorization, payment routes, and SMM APIs remain.

- [ ] **Step 1: Remove Merchant-only gateway, admin, and invoice route handlers**

Delete the listed route directories and handlers. Keep the separate `/api/v1` SMM route and `/api/member/payment/cryptomus/**` routes.

- [ ] **Step 2: Remove Merchant route protection and analytics**

Remove only the `/merchant`, `/api/merchant` branches and matchers from `proxy.ts`; preserve admin/member checks. Remove Merchant transaction queries, chart points, and summary from `app/api/admin/stats/route.ts`, retaining order and deposit statistics.

- [ ] **Step 3: Remove the Merchant gateway helper**

Delete `lib/merchant-gateway.ts` after confirming no remaining imports. Remove only `canReuseMerchantPaymentSelection`, `isMerchantPaymentExpired`, and `isUsableMerchantPaymentResult` from `lib/security-helpers.ts` and their Merchant-only tests from `test/security-helpers.test.mjs`; keep the login redirect and order-status helpers and tests. Do not move or alter the separate member deposit helpers in `lib/cryptomus.ts`.

- [ ] **Step 4: Verify remaining runtime routes and admin contracts**

Run: `npx eslint proxy.ts app/api/admin/stats/route.ts lib/security-helpers.ts test/security-helpers.test.mjs`

Expected: no lint errors.

Run: `npm test`

Expected: remaining security helper tests pass.

Confirm Merchant route directories and helper are absent; `app/api/v1/route.ts` and `app/api/member/payment/cryptomus/**` remain. Confirm admin statistics still return order/deposit values.

- [ ] **Step 5: Commit the task**

```bash
git add -A -- app/api/merchant app/api/admin/merchant app/api/v1/gateway app/api/pay/'[uuid]' app/api/gateway/cryptomus/webhook app/api/gateway/cryptomus/payout-webhook lib/merchant-gateway.ts lib/security-helpers.ts test/security-helpers.test.mjs proxy.ts app/api/admin/stats/route.ts
git commit -m "Remove Merchant gateway backend" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 3: Drop Merchant Models and Database Tables

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20261204081620_remove_merchant_gateway/migration.sql`
- Create: `prisma/migrations/migration_lock.toml`
- Regenerate: `app/generated/prisma/**`

**Interfaces:**
- Consumes: Task 2 has removed all application queries that use Merchant Prisma models.
- Produces: Prisma schema and generated client expose no Merchant models; migration drops only Merchant tables while preserving Cryptomus deposit models and tables.

- [ ] **Step 1: Remove Merchant Prisma relations and models**

Remove Merchant relation fields from `User` and remove the seven Merchant models from `prisma/schema.prisma`. Keep `CryptomusSetting`, `CryptomusTransaction`, and their fields unchanged, including `CryptomusTransaction.merchant_id`.

- [ ] **Step 2: Add a foreign-key-safe PostgreSQL removal migration**

Create the migration under the configured `prisma/migrations` directory and initialize `migration_lock.toml` with `provider = "postgresql"`. Use `DROP TABLE IF EXISTS` for exactly `merchant_transaction`, `merchant_website`, `merchant_withdrawal`, `merchant_account`, `merchant_wallet`, `merchant_withdrawal_setting`, and `merchant_gateway_setting`, in child-before-parent order. Do not drop or alter `cryptomus_setting`, `cryptomus_transaction`, or existing MongoDB trace documents.

- [ ] **Step 3: Validate and regenerate Prisma Client**

Run: `npx prisma validate`

Expected: schema validation succeeds.

Run: `npx prisma generate`

Expected: generated client completes without error and contains no Merchant models.

- [ ] **Step 4: Verify migration scope and the full application**

Inspect the migration and confirm it contains exactly the seven Merchant table drops and no Cryptomus table changes.

Run: `npm test`

Expected: all existing tests pass.

Run: `npm run build`

Expected: Prisma generation and the Next.js production build succeed.

- [ ] **Step 5: Commit the task**

```bash
git add -A -- prisma/schema.prisma prisma/migrations/20261204081620_remove_merchant_gateway/migration.sql prisma/migrations/migration_lock.toml app/generated/prisma
git commit -m "Drop Merchant gateway data models" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
