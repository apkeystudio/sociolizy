# Security Review — 2026-12-08

**Repository:** `sociolizy-master` (`dd798aa`, worktree changes listed below)
**Mode:** Static source review, partial full-repository coverage
**Scope:** Enumerated 84 Next.js API route handlers; traced all mobile v1 handlers, shared authentication/rate-limit/logging helpers, the Cryptomus deposit webhook and state updater, the public `/api/v1` order path, Prisma schema/migrations, Next.js proxy/config, and the previous security reports. No production requests, database, provider account, or deployment control plane were available.

This is not a certification that every production route and deployment control is secure. The repository has 84 API handlers; this pass concentrated detailed tracing on authentication, account ownership, deposits, orders, webhook handling, and the mobile API contract. See the earlier `SECURITY_AUDIT_REPORT.md` for the broader historical review. Its two merchant invoice-selection regressions refer to routes that are now absent from `app/api/pay` and were removed by the merchant decommission; they no longer describe a reachable route in this worktree.

## Fixed during this review

### Shared rate-limit fallback key

`lib/mobile-security.ts` previously used a fixed source-code HMAC key if neither `RATE_LIMIT_SECRET` nor `SESSION_SECRET` was available. That made per-user and per-IP limiter keys predictable across deployments. It now fails closed with an unavailable result; sensitive endpoints return 503 through the existing response helper. A secret must be configured and contain at least 32 UTF-8 bytes. Added `test/mobile-security-secret.test.mjs`.

### Ticket lookup was not owner-scoped in the database query

Member ticket detail, reply, close, and realtime authorization passed the authenticated user's UUID to `getTicketById`, but `lib/ticket-db.ts` ignored it and queried only by ticket ID. The routes checked ownership after reading the document, allowing a caller to distinguish a foreign ticket (403) from a missing one (404). The query now includes `user_uuid` whenever the caller supplies an owner; admin queries without an owner remain available. Added `test/ticket-ownership.test.mjs`.

### Diagnostic logs retained credential fragments

`lib/trace-logger.ts` previously kept the first and last characters of long sensitive values. The sanitizer now fully replaces credentials with `[REDACTED]`, including API keys, authorization values, payment keys, signatures, passwords, tokens, and cookies. Added `test/payload-sanitizer.test.mjs`.

### Cryptomus webhook body was unbounded

The public webhook parsed arbitrary request JSON before signature verification. It now uses `readBoundedJson` with a 32 KiB limit and returns 413 for oversized payloads. Added `test/cryptomus-webhook-bounds.test.mjs`.

### Production dependency advisory

`npm audit` identified a high-severity advisory in transitive `dompurify` 3.4.17 via `posthog-js`. The lockfile now resolves `dompurify` 3.5.1, and both full and production-only npm audits report zero advisories.

## Fixed during this review (follow-up)

### Deposit invoice creation now reserves idempotency before calling Cryptomus

`app/api/mobile/v1/deposit/route.ts` now creates a durable unique reservation keyed by `(user_id, idempotency_key)` before calling Cryptomus, then stores the resulting transaction and completes the reservation in a database transaction. Concurrent retries cannot create a second provider invoice. A key whose provider outcome is unknown remains reserved and returns 409; automated provider reconciliation for abandoned reservations remains an operational follow-up.

### Mobile and public API orders are persisted before provider submission

`app/api/mobile/v1/order/route.ts` and `app/api/v1/route.ts` now reserve the balance and persist a `Pending` Mongo order before provider submission. A Mongo failure before submission restores the reserved balance. Provider transport failures and malformed responses are classified as uncertain; the routes retain the pending order and debit for reconciliation instead of retrying a potentially accepted POST or issuing an unsafe refund. Successful provider acceptance updates the durable order; explicit provider rejection cancels it and restores the balance. Critical uncertainty is logged for operator reconciliation. The upstream SMM API has no idempotency contract, so requests retried by a client after an ambiguous connection may still create a second order; provider-side reconciliation/duplicate detection remains operational work.

## Deployment evidence still required

- Confirm production has a random `SESSION_SECRET` and `RATE_LIMIT_SECRET` of at least 32 bytes; rotate previously exposed values where applicable.
- Confirm `MOBILE_CLIENT_IP_HEADER` or trusted proxy headers cannot be spoofed at the origin; current rate-limit code falls back through common forwarded-IP headers.
- Exercise cross-account ticket/invoice/order access and concurrent deposit/order requests in staging.
- Confirm Cryptomus webhook delivery, rate-limit storage, provider timeouts, MongoDB availability, and operator reconciliation for pending deposit/order records.
- Verify deployment branch/runtime, cloud/network rules, backup/restore, preview access, and edge request-size limits outside this repo.

## Verification

- `npm test`: 35 passed, 0 failed (including provider timeout/no-retry coverage).
- `npx tsc --noEmit`: passed.
- `npm audit --json`: 0 vulnerabilities.
- `npm audit --omit=dev --json`: 0 vulnerabilities.
- `npm ls dompurify`: `posthog-js@1.442.0` resolves `dompurify@3.5.1`.
- `git diff --check`: passed.
- Full `npm run lint` is currently not a usable clean gate: ESLint scans vendored `.agents` skill content and reports 459 errors / 290 warnings across the repository. A focused lint of the changed existing files also reports pre-existing `no-explicit-any` findings in `lib/ticket-db.ts` and `lib/trace-logger.ts`; the new isolated helper files and webhook route should be linted separately.
- No production build, database migration, live provider call, or staging race test was run.
