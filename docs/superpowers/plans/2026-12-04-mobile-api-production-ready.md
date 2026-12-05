# Mobile API Production Ready Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/api/mobile/v1` build successfully and handle authentication, requests, balance, order, deposit, and ticket operations safely in production.

**Architecture:** Keep PostgreSQL/Prisma as the authoritative account, balance, and deposit state. Use MongoDB cluster documents as mirrored order/deposit records for regional reads. Share bounded JSON parsing and PostgreSQL-backed rate limiting across mutating mobile routes, and update MongoDB with idempotent upserts keyed by invoice/order ID.

**Tech Stack:** Next.js 16 Route Handlers, Prisma 7/PostgreSQL, MongoDB, bcryptjs, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-04-mobile-api-production-security-design.md`

## Global Constraints

- Password minimum is 15 Unicode code points and maximum 72 UTF-8 bytes.
- Sensitive JSON request bodies are limited to 16 KiB.
- The PostgreSQL rate limiter fails closed and stores only HMAC-hashed keys.
- PostgreSQL remains the authoritative balance and paid-deposit ledger; MongoDB uses idempotent mirrors.
- Every mobile mutation must return `413`, `415`, `429`, or `503` for the applicable request/security failure.
- Production build must compile TypeScript successfully and `npm test` must pass.

## Review Focus

- Oversized or malformed JSON must be rejected before business logic; pin in the bounded JSON tests.
- Order balance must not be lost or debited twice when MongoDB/provider operations fail; pin in route/helper tests or static source checks.
- Deposit invoice creation and every paid/status update must upsert MongoDB by `order_id`; pin with source-level tests and helper tests.
- Concurrent duplicate deposit callbacks must not create duplicate credit or Mongo status divergence; pin with update-state tests.
- Ticket/order payloads and repeated mutations must be bounded and rate limited; pin with static route coverage tests and 429 behavior.

---

### Task 1: Fix Build and Security Helper Type Safety

**Files:**
- Modify: `lib/mobile-security.ts`
- Modify: `app/api/mobile/v1/auth/login/route.ts:52-58`
- Modify: `app/api/auth/register/route.ts:82-88`
- Modify: `app/api/admin/user/[id]/route.ts:92-100`
- Test: `test/security-helpers.test.mjs`
- Test: `test/security-helpers.test.mjs`

**Interfaces:**
- Consumes: existing `RateLimitResult`, `readBoundedJson`, `validatePassword`.
- Produces: an exhaustively narrowed `RateLimitResult` and type-safe unknown request fields.

- [ ] **Step 1: Add failing assertions for an unavailable limiter and unknown login identifier**

In `test/security-helpers.test.mjs`, add source-level or pure-helper assertions only where a pure helper is available. If route behavior cannot be imported safely, add static coverage assertions for:
- `checkMobileRateLimits` is narrowed with `result.unavailable === true`.
- Login trace payload only passes `identifier` to username when it is a string.
- Web register only passes `password` to bcrypt after `typeof password === "string"`.
- Admin user update only passes `password` to bcrypt after `typeof password === "string"`.

- [ ] **Step 2: Run the test and confirm it fails before implementation**

Run: `npm test`

Expected: FAIL because build/type assertions or source guards are not yet present.

- [ ] **Step 3: Fix `RateLimitResult` narrowing**

In `lib/mobile-security.ts`, change `checkMobileRateLimits` and `rateLimitResponse` call sites to use explicit branches:
- `if ("unavailable" in result && result.unavailable)`.
- `if (!("retryAfterSeconds" in result) || result.allowed)`.
Or add a type predicate helper that is type-safe for both union branches.

- [ ] **Step 4: Add runtime type guards to build-failing routes**

In `app/api/mobile/v1/auth/login/route.ts`, before trace logging, set `username: typeof identifier === "string" ? identifier : null`.
In `app/api/auth/register/route.ts`, require `typeof name === "string"`, `typeof username === "string"`, `typeof email === "string"`, and `typeof password === "string"` before business logic.
In `app/api/admin/user/[id]/route.ts`, guard `typeof password === "string" && password.length > 0` before `validatePassword` and `bcrypt.hash`.

- [ ] **Step 5: Run targeted tests and production build**

Run: `npm test && npm run build`

Expected: PASS with no TypeScript build errors.

- [ ] **Step 6: Commit**

```bash
git add lib/mobile-security.ts app/api/mobile/v1/auth/login/route.ts app/api/auth/register/route.ts app/api/admin/user/[id]/route.ts test/security-helpers.test.mjs
git commit -m "fix: resolve mobile production build type errors"
```

### Task 2: Add Bounded JSON and Rate Limits to Mutating Mobile Routes

**Files:**
- Modify: `app/api/mobile/v1/order/route.ts`
- Modify: `app/api/mobile/v1/ticket/route.ts`
- Modify: `app/api/mobile/v1/ticket/[id]/route.ts`
- Test: `test/security-helpers.test.mjs`

**Interfaces:**
- Consumes: `readBoundedJson`, `checkMobileRateLimits`, `rateLimitResponse`.
- Produces: route responses with status `400`, `413`, `415`, `429`, or `503` and a bounded JSON payload shape.

- [ ] **Step 1: Add failing static coverage assertions**

Add tests asserting all mutating routes import `readBoundedJson` and `checkMobileRateLimits`, and that order/ticket routes do not use `request.json()` directly.

- [ ] **Step 2: Run test and confirm failure**

Run: `npm test`

Expected: FAIL because routes do not satisfy source coverage.

- [ ] **Step 3: Harden order POST**

Use `readBoundedJson` with 16 KiB. Apply a per-user/per-IP bucket `mobile-order-create` with limit 30 and 15-minute window after app/user authentication. Reject malformed, non-JSON, and oversized payloads.

- [ ] **Step 4: Harden ticket POST and `[id]` POST/PUT**

Use `readBoundedJson` with 16 KiB. Apply:
- `mobile-ticket-create`, limit 20 per 15 minutes.
- `mobile-ticket-reply`, limit 60 per 15 minutes.
- `mobile-ticket-close`, limit 20 per 15 minutes.
Use user UUID as the identity subject.

- [ ] **Step 5: Run tests and build**

Run: `npm test && npm run build`

Expected: PASS.

### Task 3: Make Order Transactions Durable and Idempotent

**Files:**
- Modify: `lib/mongodb.ts`
- Modify: `app/api/mobile/v1/order/route.ts`
- Test: `test/security-helpers.test.mjs`

**Interfaces:**
- Produces: `createOrderInMongo` remains available and initial order mirror is saved before provider submission.
- Requires: invoice values contain no ambiguous special characters and are unique per attempt.

- [ ] **Step 1: Add failing source assertions for order integrity**

Add assertions that order route:
- validates `amount`, `target`, `service_id`, and `custom_comments` types/lengths.
- saves the MongoDB mirror before provider submission.
- refunds via Prisma if provider or mirror failure occurs.
- uses a cryptographically generated invoice suffix.
- has a unique MongoDB invoice index.

- [ ] **Step 2: Run test and confirm failure**

Run: `npm test`

Expected: FAIL.

- [ ] **Step 3: Generate secure invoice identifiers**

Replace `Math.random()` in `generateInvoice()` with `crypto.randomBytes(6).toString("base64url").toUpper...` and prefix `INV-${YYYYMMDD}-`.

- [ ] **Step 4: Save initial order mirror**

After successful balance debit, call `createOrderInMongo` with status `"Pending"` before provider submission. If MongoDB save throws, increment balance back and return `503`.

- [ ] **Step 5: Update provider state safely**

If provider submission succeeds, update the existing MongoDB order with provider order ID and status `"Processing"`; if provider submission fails, update it to `"Failed"`, refund Prisma balance, and return `400`.

- [ ] **Step 6: Add unique MongoDB invoice index**

In `getOrderSmmCollection`, add a unique index for `{ invoice: 1 }`. Keep it as a best-effort background index because MongoDB availability and legacy data determine whether deployment applies it.

- [ ] **Step 7: Run tests and build**

Run: `npm test && npm run build`

Expected: PASS.

### Task 4: Mirror Deposit Transactions into MongoDB

**Files:**
- Modify: `lib/mongodb.ts`
- Modify: `app/api/member/payment/cryptomus/route.ts`
- Modify: `app/api/payment/cryptomus/webhook/route.ts`
- Modify: `app/api/member/payment/cryptomus/sync/route.ts`
- Modify: `app/api/mobile/v1/history/deposit/route.ts`
- Modify: `app/api/mobile/v1/dashboard/route.ts`
- Test: `test/security-helpers.test.mjs`

**Interfaces:**
- Produces: `DepositSmmDocument`, `upsertDepositInMongo`, `updateDepositInMongo`, `getDepositsFromMongo`.
- The Mongo mirror stores `uuid_user`, `order_id`, `amount`, `currency`, `crypto_amount`, `crypto_currency`, `payment_status`, `txid`, `invoice_url`, `create_at`, `update_at`, and `server_area`.

- [ ] **Step 1: Add failing assertions for deposit mirroring**

Add static tests asserting:
- Cryptomus invoice creation calls `upsertDepositInMongo`.
- Webhook and sync status updates call `upsertDepositInMongo` or `updateDepositInMongo`.
- Mobile deposit history/dashboard prefer or supplement MongoDB mirror data safely.

- [ ] **Step 2: Run test and confirm failure**

Run: `npm test`

Expected: FAIL.

- [ ] **Step 3: Add typed deposit Mongo helpers**

Implement `DepositSmmDocument` and:
- `upsertDepositInMongo(data, serverArea, userUuid): Promise<DepositSmmDocument>`
- `getDepositsFromMongo(uuidUser, limit, serverArea): Promise<DepositSmmDocument[]>`
Use collection `deposit_smm`, unique index `{ order_id: 1 }`, and `{ uuid_user: 1, create_at: -1 }`.

- [ ] **Step 4: Upsert pending deposit**

After successful PostgreSQL `cryptomusTransaction.create`, call `upsertDepositInMongo` using the user's `server_area`. If MongoDB mirror creation fails, log it and do not claim the invoice was lost; return success only after PostgreSQL remains authoritative and an alerting log is emitted. Prefer retry once.

- [ ] **Step 5: Mirror deposit status changes**

In webhook and sync handlers, after `applyCryptomusDepositUpdate` returns, upsert the updated transaction to MongoDB. PostgreSQL crediting remains the only balance mutation.

- [ ] **Step 6: Read deposit history consistently**

Update mobile deposit history/dashboard to read PostgreSQL as authoritative, and use Mongo mirror only if a future fast mirror mode is introduced; do not return Mongo-only data without PostgreSQL ownership checks. The first production implementation may remain PostgreSQL-backed for reads while mirror writes are mandatory.

- [ ] **Step 7: Run tests and build**

Run: `npm test && npm run build`

Expected: PASS.

### Task 5: Add Ticket and Order Response/Schema Documentation

**Files:**
- Modify: `MOBILE-API-DOC.MD`

**Interfaces:**
- Documents request limits and security behavior for project mobile consumers.

- [ ] **Step 1: Update top security notice**

Document 16 KiB JSON limit for all mutating mobile endpoints, `429`, `413`, `415`, `503`, and current auth/rate-limit thresholds.

- [ ] **Step 2: Add ticket mutation limits**

Document create/reply/close limits and exact response shapes for `400`, `429`, and `503`.

- [ ] **Step 3: Add order and deposit storage contract**

Document that PostgreSQL is authoritative for balance/deposit and MongoDB mirrors regional order/deposit history. Document provider failure balance refund and no-double-debit behavior.

- [ ] **Step 4: Verify every endpoint has headers and error status**

Compare route files against documentation sections and ensure no documented endpoint omits `x-api-app` or user token requirements incorrectly.

- [ ] **Step 5: Commit documentation**

```bash
git add MOBILE-API-DOC.MD
git commit -m "docs: document production mobile api safeguards"
```

### Task 6: Final Verification

**Files:**
- Verify: `app/api/mobile/**/*`
- Verify: `lib/mobile-security.ts`
- Verify: `lib/mongodb.ts`
- Verify: `MOBILE-API-DOC.MD`

- [ ] **Step 1: Run full test suite**

Run: `npm test`

Expected: 10 or more tests pass.

- [ ] **Step 2: Run production build**

Run: `npm run build`

Expected: build completes successfully.

- [ ] **Step 3: Review diff**

Run: `git --no-pager diff --stat && git --no-pager diff --check`

Expected: no whitespace errors and only intended files changed.

- [ ] **Step 4: Confirm deployment prerequisites**

Verify migration exists and deployment docs state:
- `prisma migrate deploy`
- `MOBILE_CLIENT_IP_HEADER`
- `RATE_LIMIT_SECRET`
- trusted ingress strips/spoofed IP headers
- MongoDB cluster nodes configured
