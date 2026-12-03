# Security Regression Report

**Project:** sociolizy / `master-smm`  
**Assessment date:** 2026-12-04 (Asia/Jakarta)  
**Revision:** `19542cb97fb239576970f8c3e032a58e1d6f19a7` (`fixed Bug Balance`)  
**Worktree:** dirty; uncommitted changes and untracked files were present and included in source review. Findings in the changed invoice route are attributed to the current worktree, not to a commit.  
**Previous assessment:** [`SECURITY_AUDIT_REPORT.md`](SECURITY_AUDIT_REPORT.md), snapshot 2026-12-03.

## Executive summary

The review rechecked all 12 numbered findings in the prior report and its additional merchant-payment duplicate-credit finding. The source fixes for authentication, realtime channel authorization, order/payout balance handling, webhook SSRF protection, invoice coin policy, database diagnostics, and deposit credit idempotency remain present. Two regressions were found in the current public merchant invoice coin-selection flow: it may create a new payment for an invoice that became paid after the initial read, and it holds a database transaction/advisory lock open while making a provider network request.

| Classification | Count |
|---|---:|
| FIXED | 10 |
| PARTIALLY FIXED | 3 |
| STILL VULNERABLE | 0 |
| REGRESSION | 2 |
| NOT REPRODUCIBLE | 0 |

These labels describe the source-level evidence. They do not certify live deployment configuration. Production authentication, cron, callback routing, cloud controls, database network exposure, and secret rotation could not be checked from this workspace.

## Prior findings: regression status

| Prior finding | Status | Current evidence and conclusion |
|---|---|---|
| F-01 Hard-coded session signing fallback | **FIXED** | [`lib/auth.ts:16-19`](lib/auth.ts#L16) rejects missing or under-32-byte `SESSION_SECRET`; there is no fallback signing key. Production secret provisioning and rotation remain outside repository evidence. |
| F-02 Public Pusher channels | **FIXED** | Current trigger search found sensitive channels use `private-*`, including [`lib/order-sync.ts:266-275`](lib/order-sync.ts#L266). [`app/api/pusher/auth/route.ts:32-67`](app/api/pusher/auth/route.ts#L32) checks current DB identity/role/session version and member/ticket ownership. No legacy public trigger names were found in `app/` or `lib/`. |
| F-03 Concurrent member/API order overspend | **FIXED** | [`app/api/member/order/route.ts:234-243`](app/api/member/order/route.ts#L234) and [`app/api/v1/route.ts:293-300`](app/api/v1/route.ts#L293) conditionally reserve funds with `balance >= priceSale` before provider submission. Explicit provider rejection refunds. No concurrency test was run. |
| F-04 Merchant withdrawal race / duplicate payout settlement | **FIXED** | [`lib/merchant-gateway.ts:416-444`](lib/merchant-gateway.ts#L416) reserves the wallet and creates withdrawal in a transaction; [`app/api/gateway/cryptomus/payout-webhook/route.ts:47-80`](app/api/gateway/cryptomus/payout-webhook/route.ts#L47) transitions only `PROCESSING` withdrawals and changes wallet in the same transaction. |
| F-05 Stale browser authorization after reset/role change | **FIXED** | [`proxy.ts:13-27`](proxy.ts#L13) re-reads user UUID, role, and session version; [`app/api/auth/reset-password/route.ts:63`](app/api/auth/reset-password/route.ts#L63) increments the version. [`app/api/admin/user/[id]/route.ts:81`](app/api/admin/user/[id]/route.ts#L81) also invalidates sessions on role change. |
| F-06 Callback-test SSRF / webhook egress | **FIXED** | [`lib/safe-webhook-fetch.ts:32-49`](lib/safe-webhook-fetch.ts#L32) enforces HTTPS and rejects private/special resolved addresses; lines 56-109 pin the IP and revalidate redirects. Reviewed merchant webhook dispatch call sites use this helper. This is static review; no DNS rebinding/network test was performed. |
| F-07 Public invoice coin-policy bypass | **FIXED** | [`app/api/pay/[uuid]/select-coin/route.ts:61-73`](app/api/pay/%5Buuid%5D/select-coin/route.ts#L61) checks both merchant and global allowlists before provider creation. The separate paid-state race in F-R2 is a new issue, not a recurrence of this policy bypass. |
| F-08 Dependency advisories | **FIXED** | Read-only `npm audit --json` and `npm audit --omit=dev --json` both completed with 0 vulnerabilities (663 dependency entries reported by npm). No install or lockfile update was performed. |
| F-09 Public database diagnostic disclosure | **FIXED** | [`app/api/test-db/route.ts:4-18`](app/api/test-db/route.ts#L4) returns a generic unavailable message and logs the exception server-side; it does not return database identity or raw driver errors. |
| F-10 Cron missing-secret / query-string authentication | **PARTIALLY FIXED** | [`app/api/cron/order-status/route.ts:19-24`](app/api/cron/order-status/route.ts#L19) fails closed in production without `CRON_SECRET`, and the implementation accepts header credentials or a current Admin session, not a query secret. Development intentionally permits no secret, and the file's introductory comment at lines 12-15 still claims query-string support. The production environment was not available to verify its actual mode/configuration. |
| F-11 Request-header-derived payment callback host | **PARTIALLY FIXED** | Current invoice route [`app/api/pay/[uuid]/select-coin/route.ts:76-84`](app/api/pay/%5Buuid%5D/select-coin/route.ts#L76) requires a canonical HTTPS `APP_URL`/`NEXT_PUBLIC_APP_URL`; provider callback URL is built from it, not request headers. The ignored local `.env` key inventory contained neither URL variable, so this checkout cannot complete that payment setup; this is local configuration evidence only, not proof about production. Production URL and callback delivery remain unverified. |
| F-12 Cloud/deployment controls unavailable | **PARTIALLY FIXED** | Repository review still cannot establish live IAM, network/database exposure, preview deployment access, backups, edge controls, or production headers. No deployment control-plane access or IaC evidence sufficient to verify these controls was available. Treat this as an unresolved validation item, not a confirmed exploitable defect. |
| Prior additional merchant duplicate paid-callback credit | **FIXED** | [`app/api/gateway/cryptomus/webhook/route.ts:65-99`](app/api/gateway/cryptomus/webhook/route.ts#L65) validates invoice amount, compare-and-sets a non-PAID transaction, and credits the wallet in the same transaction only when the state changes. |

## New regression findings

### F-R1 — Public invoice request holds database transaction open during provider call

**Classification:** REGRESSION  
**Severity:** Medium  
**CWE:** CWE-400 (Uncontrolled Resource Consumption)  
**OWASP:** API4:2023 Unrestricted Resource Consumption; A04:2025 Insecure Design

**Evidence:** [`app/api/pay/[uuid]/select-coin/route.ts:86-122`](app/api/pay/%5Buuid%5D/select-coin/route.ts#L86) opens a Prisma transaction, takes a transaction-scoped advisory lock, and calls `createCryptomusDirectPayment` before the transaction completes. The provider call in [`lib/merchant-gateway.ts:189-198`](lib/merchant-gateway.ts#L189) can wait up to 15 seconds; the enclosing transaction timeout is 30 seconds.

**Scenario:** A caller who knows a public invoice UUID can issue concurrent selection requests. Each request can retain a database connection and lock while awaiting the external provider; requests for one UUID serialize behind the lock. A burst across invoices can consume the connection pool and delay unrelated application database work. No load test was run; the network call inside the transaction is directly visible in source.

**Recommendation:** Do not hold a database transaction open across the provider request. Use a durable idempotency/reservation state to serialize invoice selection, commit that state, call Cryptomus outside the transaction, then persist the response with a compare-and-set and recover abandoned reservations.

### F-R2 — Paid invoice can receive a new payment address during a callback race

**Classification:** REGRESSION  
**Severity:** Medium  
**CWE:** CWE-362 (Race Condition), CWE-841 (Improper Enforcement of Behavioral Workflow)  
**OWASP:** API6:2023 Unrestricted Access to Sensitive Business Flows; A04:2025 Insecure Design

**Evidence:** The route returns early for `PAID` only from its initial read at [`app/api/pay/[uuid]/select-coin/route.ts:42-50`](app/api/pay/%5Buuid%5D/select-coin/route.ts#L42). After locking, it re-reads the transaction at lines 89-92. The reuse branch applies only when status is not `PAID` at lines 94-99; a now-paid transaction falls through to create a new provider payment at line 101 and overwrites payment details at lines 110-119. The signed merchant callback only credits when it transitions a non-PAID record at [`app/api/gateway/cryptomus/webhook/route.ts:71-99`](app/api/gateway/cryptomus/webhook/route.ts#L71).

**Scenario:** The payment callback marks the invoice paid after the route's initial lookup but before its locked re-read. The route can then generate and return a fresh payment address while leaving the record PAID. A payer who sends funds to that address may not receive a second credit because the callback compare-and-set sees PAID and exits. This is a source-traced race; it was not dynamically reproduced.

**Recommendation:** Recheck status and expiry after acquiring the lock. If already paid, return the paid response and do not call the provider. Ensure provider creation and persisted invoice state have an idempotent recovery path.

## Current cross-cutting checks

### Authentication and authorization

Static review confirms signed sessions fail closed without a valid secret, protected `proxy.ts` routes consult current database role/session version, and Pusher channel authorization verifies ownership. The admin API namespace is role-gated in the proxy. No live browser/API tests were run, so route matching and cookie behavior were not dynamically exercised. The new login redirect helper is applied in [`app/auth/login/login-form.tsx`](app/auth/login/login-form.tsx); source inspection showed same-origin redirect validation.

### API access and financial state

Member and API-key order paths use conditional balance reservations. Deposit callback updates use a compare-and-set and transactional balance increment in [`lib/cryptomus-deposit-update.ts`](lib/cryptomus-deposit-update.ts). Public invoice UUIDs function as bearer references; rate limits and production edge protections could not be confirmed. The two invoice-selection regressions above are the only newly confirmed source findings in this pass.

### Database and cloud

Reviewed balance and payment-state mutations use Prisma parameterized operations and transactions for the inspected critical flows. No live database grants, network ACLs, backup configuration, or provider cloud controls were available, so least privilege, external exposure, and recoverability remain unverified.

### Dependencies and secrets

Both npm audits reported 0 advisories: full dependency tree and production-only dependency tree. `gitleaks`, `trufflehog`, `osv-scanner`, and `trivy` were not installed in the workspace. A content-only credential-pattern search, with output limited to file paths, returned one match in OWASP test-data documentation; it did not establish an actual secret. The ignored `.env` was not tracked by Git; only variable names were inspected, never values. Its local key list lacked `SESSION_SECRET`, `APP_URL`/`NEXT_PUBLIC_APP_URL`, and `CRON_SECRET`. This may prevent local auth/payment/cron flows and says nothing conclusive about production configuration.

### AI risk

The prior report's bounded admin-only text-generation assessment remains applicable. This regression pass found no new model-controlled authorization, tool execution, or money-movement path. No live model calls or prompt-injection tests were performed.

## Scanner and verification record

- `npm audit --json`: completed, 0 vulnerabilities.
- `npm audit --omit=dev --json`: completed, 0 vulnerabilities.
- `git diff --check`: completed without whitespace errors.
- Repository searches: Pusher channel names, outgoing fetch call sites, critical balance updates, session-version use, and credential-like patterns.
- No project tests, build, runtime, exploit, live provider, production environment, or database access was performed. The project-controlled test suite was not executed.
- Worktree is dirty with pre-existing changes; no application source files were modified as part of this assessment. The assessment changed only this report and the historical-report pointer.

## Remediation priority

1. Fix F-R2 immediately by checking paid/expired state under the invoice lock and never generating a new address for a settled invoice.
2. Fix F-R1 by moving the provider call outside the database transaction and implementing persistent idempotent reservation/recovery.
3. Verify production `SESSION_SECRET`, canonical HTTPS callback URL, `CRON_SECRET`, and Cryptomus callback delivery using redacted operational evidence.
4. Validate deployment/cloud controls, database network access/grants, edge rate limits, and backups in the relevant control planes.
5. Correct the stale cron route comment so it matches the accepted authentication mechanisms.
