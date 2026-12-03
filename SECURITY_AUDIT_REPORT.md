# Security Audit Report

**Project:** `master-smm`  
**Audit snapshot:** 2026-12-03 (Asia/Jakarta)  
**Auditor mode:** source/configuration review; no runtime or live-environment testing  
**Reviewed revision:** worktree at branch `master`, HEAD `757ac6105152b66c0489c04af4db04c42c3d8ded`; worktree was already dirty when reviewed.

## Executive summary

The current source contains two high-impact access-control/data-exposure issues and several medium-risk money-flow and server-side request issues. The most urgent is a hard-coded fallback HMAC key for sessions: if production omits `SESSION_SECRET` or configures a value shorter than 32 bytes, an attacker can sign a session with `level: "Admin"`. Public Pusher channels also disclose admin notifications, ticket activity, orders, and registration data to anyone who knows the public Pusher app key. Order and merchant payout flows have check-then-update balance races that allow concurrent requests to overspend.

The earlier deposit-credit path is materially hardened in this snapshot: the Cryptomus webhook verifies its signature, validates the invoice amount/status, and uses a transactional compare-and-set to credit at most once. The member sync and invoice-status endpoints query Cryptomus and require ownership of the deposit. I found no current source path allowing a member to submit an arbitrary balance increment. This does not establish why all production deposits expired; live Cryptomus settings, callback delivery, environment variables, and provider logs were unavailable.

| Severity | Count | Findings |
|---|---:|---|
| Critical | 0 | — |
| High | 2 | Weak/default session signing key; public realtime admin channels |
| Medium | 5 | Concurrent order overspend; concurrent payout overspend; stale session authorization; callback-test SSRF; merchant coin allowlist bypass |
| Low | 2 | Dependency advisories in development tooling; public database diagnostic disclosure |
| Needs validation | 3 | Cron authentication fallback; request-header-derived payment callback host; production security/cloud controls |

Severity is based on demonstrated application impact, not solely a scanner's package severity. “Needs validation” items have no severity assigned because the required production configuration is not present in the repository.

## Scope and methodology

Reviewed the repository worktree across the Next.js frontend, API route handlers, shared libraries, Prisma schema/configuration, dependency manifests and lockfile, and deployment/configuration files present in the project. Read and followed `.security/owasp-secure-agent-playbook/CLAUDE.md`, its report/finding templates, and the relevant plugin procedures for OWASP Top 10 web review, API security, SCA, secret scanning, IaC/cloud review, and AI/LLM risk review. Mapped findings to OWASP Top 10:2025 and OWASP API Security Top 10:2023 categories where applicable; CWE IDs are included per finding.

Read-only checks included repository searches and source tracing, plus `npm audit --json` against the existing lockfile (completed with registry access). No project files other than this requested report were changed. No tests, builds, live requests, exploit attempts, database access, provider calls, or deployment changes were made.

The starting worktree was not clean. The deposit-related files listed in `git status` were reviewed as part of the current snapshot, not attributed to the clean HEAD. This report does not modify or reset those existing changes.

## Detailed findings

### F-01 — Hard-coded fallback session secret can forge administrator sessions

**Severity:** High  
**CWE:** CWE-321 (Use of Hard-coded Cryptographic Key), CWE-384 (Session Fixation / session integrity failure)  
**OWASP:** A07:2025 Identification and Authentication Failures; API2:2023 Broken Authentication

**Evidence:** [lib/auth.ts](/Volumes/Project/NextJs/sociolizy-master/lib/auth.ts:15) falls back to the fixed literal at lines 15–20 when `SESSION_SECRET` is missing or shorter than 32 bytes. Lines 81–93 sign all session fields, including `level`, with that key. [middleware.ts](/Volumes/Project/NextJs/sociolizy-master/middleware.ts:51) authorizes `/api/admin/*` solely when the signed token says `level === "Admin"` (lines 63–73).

**Scenario:** If production has no `SESSION_SECRET`, or a value below the code's minimum, an attacker can construct a valid signed token with an arbitrary user identity and Admin level. Middleware then admits the forged token to the admin API surface. The production environment was not available, so whether the fallback is active must be checked immediately.

**Recommendation:** Remove the fallback and fail closed at startup if the secret is missing or too short. Generate a high-entropy secret, rotate it, invalidate existing sessions, and check the user's current database role for privileged actions rather than treating a long-lived token claim as the sole authority.

### F-02 — Public Pusher channels expose admin and user activity

**Severity:** High  
**CWE:** CWE-862 (Missing Authorization), CWE-200 (Exposure of Sensitive Information)  
**OWASP:** A01:2025 Broken Access Control; API1:2023 Broken Object Level Authorization; API3:2023 Broken Object Property Level Authorization

**Evidence:** [app/admin/components/admin-realtime-notifier.tsx](/Volumes/Project/NextJs/sociolizy-master/app/admin/components/admin-realtime-notifier.tsx:29) subscribes directly to `admin-notifications`, `admin-orders`, and `admin-deposits` as ordinary public channels. There is no Pusher channel authorization endpoint in the repository. The Pusher app key is exposed to the frontend by design; only the server secret is private in [lib/pusher.ts](/Volumes/Project/NextJs/sociolizy-master/lib/pusher.ts:3). Server routes publish sensitive payloads to these channels, including registration email/UUID at [app/api/auth/register/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/auth/register/route.ts:217), order target and price at [app/api/member/order/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/member/order/route.ts:297), and ticket activity/content at [app/api/member/ticket/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/member/ticket/route.ts:47) and [app/api/member/ticket/[id]/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/member/ticket/[id]/route.ts:65). Member and ticket detail channels also use public `member-*` and `ticket-*` names.

**Scenario:** Anyone who obtains the public Pusher key can subscribe to channel names and collect live user registration details, order destinations/amounts, deposit updates, and ticket metadata/messages. Sequential or exposed ticket IDs make ticket-channel enumeration more practical. This is an information disclosure issue even without access to the admin web UI.

**Recommendation:** Move sensitive events to Pusher private/presence channels and implement an authorization endpoint that authenticates the user and enforces Admin or ticket/member ownership for each channel. Do not publish email, UUID, full order target, balances, or message content to public channels. Rotate/review exposed data only if private credentials, not the public app key, were exposed.

### F-03 — Concurrent member/API orders can spend the same balance repeatedly

**Severity:** Medium  
**CWE:** CWE-362 (Race Condition), CWE-191 (Integer Underflow)  
**OWASP:** A04:2025 Insecure Design; API6:2023 Unrestricted Access to Sensitive Business Flows

**Evidence:** [app/api/member/order/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/member/order/route.ts:217) checks a previously read balance, calls the upstream provider (lines 238–260), then unconditionally decrements at lines 263–271. The API-key flow repeats the read/check/call/unconditional-decrement sequence in [app/api/v1/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/v1/route.ts:262) and lines 322–330. By comparison, [app/api/mobile/v1/order/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/mobile/v1/order/route.ts:163) uses a conditional `balance >= priceSale` update.

**Scenario:** Two or more concurrent requests from one member can all pass the same balance check, submit paid upstream orders, and then each decrement the balance below zero. This creates provider cost/fulfillment without sufficient funds. No concurrency test was run; the unsafe ordering is directly present in the code.

**Recommendation:** Atomically reserve/debit with a conditional database update (`balance >= amount`) before creating an upstream order. If provider submission fails, release the reservation exactly once. Add idempotency keys and reconcile provider order creation with the balance reservation so retries cannot duplicate charges or orders.

### F-04 — Merchant withdrawals have a check-then-debit race

**Severity:** Medium  
**CWE:** CWE-362 (Race Condition), CWE-191 (Integer Underflow)  
**OWASP:** A04:2025 Insecure Design; API6:2023 Unrestricted Access to Sensitive Business Flows

**Evidence:** [lib/merchant-gateway.ts](/Volumes/Project/NextJs/sociolizy-master/lib/merchant-gateway.ts:385) reads the wallet and checks its balance, then unconditionally decrements available balance and increments locked balance at lines 394–401. The withdrawal record is created afterward at lines 403–417. The member-accessible route calls this helper at [app/api/merchant/withdraw/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/merchant/withdraw/route.ts:138).

**Scenario:** Concurrent payout requests can all observe the same available balance and each lock funds, making the wallet negative or creating payouts beyond the merchant's balance. The updates and withdrawal insertion are also not one transaction, so a failure between them can leave accounting inconsistent.

**Recommendation:** Reserve funds through a conditional atomic update requiring `balance >= amount`; create the withdrawal row in the same database transaction. Use idempotency protection for provider payout submission and ensure failure/refund paths transition a withdrawal once.

### F-05 — Password reset and role changes do not revoke browser sessions

**Severity:** Medium  
**CWE:** CWE-613 (Insufficient Session Expiration)  
**OWASP:** A07:2025 Identification and Authentication Failures; API2:2023 Broken Authentication

**Evidence:** [app/api/auth/reset-password/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/auth/reset-password/route.ts:57) increments `mobile_session_version`, but browser session creation at [app/api/auth/login/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/auth/login/route.ts:109) does not include or validate that version. `verifySessionToken` validates signature and expiry but not the database account/role at [lib/auth.ts](/Volumes/Project/NextJs/sociolizy-master/lib/auth.ts:100). The token lifetime is seven days. The same stale role claim is used for admin authorization in middleware.

**Scenario:** A stolen browser cookie remains valid for up to seven days after password reset, account deletion, or admin demotion. A previously privileged session can retain Admin authorization during that window.

**Recommendation:** Add a server-side session version/revocation check for browser sessions or use short-lived sessions backed by a revocation store. Increment the version on password reset, role change, and account disable/delete; re-check current account status and role before sensitive operations.

### F-06 — Member callback test can make server-side requests to arbitrary hosts

**Severity:** Medium  
**CWE:** CWE-918 (Server-Side Request Forgery)  
**OWASP:** A10:2025 Mishandling of Exceptional Conditions / SSRF; API7:2023 Server Side Request Forgery

**Evidence:** Authenticated members can provide any `callback_url` passing `startsWith("http")` at [app/api/member/callback/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/member/callback/route.ts:68), which is passed to `sendTestWebhookPing` at lines 78–80. The shared sender uses `fetch` and follows redirects at [lib/webhook-dispatcher.ts](/Volumes/Project/NextJs/sociolizy-master/lib/webhook-dispatcher.ts:82). There is no URL/IP/redirect destination validation before the request.

**Scenario:** A member can direct the application server to request localhost, private network, link-local, or cloud metadata addresses and use response status/timing/error output as a probe. Redirect following can bypass a hostname-only check if one is later added. Whether internal services are reachable depends on the deployment network.

**Recommendation:** Parse and normalize URLs; permit only required schemes/ports; resolve DNS and block loopback, private, link-local, multicast, and metadata ranges for IPv4 and IPv6; revalidate every redirect target and guard against DNS rebinding. Prefer an egress proxy with an explicit destination allowlist. Apply the same control to all webhook delivery paths.

### F-07 — Public invoice endpoint bypasses merchant allowed-coin policy

**Severity:** Medium  
**CWE:** CWE-602 (Client-Side Enforcement of Server-Side Security), CWE-20 (Improper Input Validation)  
**OWASP:** A01:2025 Broken Access Control; API3:2023 Broken Object Property Level Authorization

**Evidence:** The checkout page derives visible options from `merchant.allowedCoins` at [app/pay/[uuid]/page.tsx](/Volumes/Project/NextJs/sociolizy-master/app/pay/[uuid]/page.tsx:54), but the server endpoint accepts arbitrary `coin` and `network` from the request at [app/api/pay/[uuid]/select-coin/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/pay/[uuid]/select-coin/route.ts:14) and passes them directly to `createCryptomusDirectPayment` at lines 65–73. The only invoice constraints checked are existence, paid status, and expiration.

**Scenario:** A visitor who has an invoice UUID can bypass the UI and request a payment currency/network the merchant deliberately disabled. This can produce unsupported settlement, reconciliation failures, or customer funds sent through a payment choice the merchant did not authorize.

**Recommendation:** Enforce the merchant and global allowlists in the API after canonical normalization. Reject unsupported combinations before contacting Cryptomus, and prevent repeated coin selection from replacing an already-issued payment address unless the prior payment is safely invalidated.

### F-08 — Dependency audit reports vulnerable development-tool packages

**Severity:** Low (application-context severity; see advisory severities below)  
**CWE:** CWE-78 (OS Command Injection), CWE-1333 (Inefficient Regular Expression Complexity), CWE-405 (Asymmetric Resource Consumption)  
**OWASP:** A06:2025 Software Supply Chain Failures

**Evidence:** `npm audit --json` on the current lockfile reported **11 advisories**: 1 critical, 3 high, and 7 moderate. The critical advisory is `cross-spawn` 7.0.6 (`GHSA-ghv9-86vm-4v8m`, Windows batch-file command injection; CWE-78). High advisories include `effect` 3.20.0 (`GHSA-7589-6fvf-x4pw`, ReDoS; CWE-1333) and the Prisma CLI/config dependency chain. Moderate advisories include `minimatch` 10.2.6 (`GHSA-g3hv-75wg-m249`, resource amplification; CWE-405; plus `GHSA-c859-jr93-m5j4`) and affected `typescript-eslint` packages. Lockfile evidence: [package-lock.json](/Volumes/Project/NextJs/sociolizy-master/package-lock.json:3943), [package-lock.json](/Volumes/Project/NextJs/sociolizy-master/package-lock.json:4355), [package-lock.json](/Volumes/Project/NextJs/sociolizy-master/package-lock.json:6823), and direct Prisma dev dependency in [package.json](/Volumes/Project/NextJs/sociolizy-master/package.json:41).

`npm ls` shows these are in the ESLint/Prisma development-tool dependency chains; the vulnerable cross-spawn advisory is specifically Windows batch execution. The scan does not establish that production installs or invokes these tools. Therefore application-context severity is Low, while the raw advisory scores are more severe and should be addressed in developer/CI environments.

**Scenario:** A developer or CI job running affected tools on Windows may hit the cross-spawn issue through unsafe batch-file spawning; crafted inputs to vulnerable regex/config paths may cause excessive CPU. No exploit path from unauthenticated production traffic to these dev tools was found.

**Recommendation:** Upgrade `cross-spawn`, Prisma CLI/config and transitive `effect`, `typescript-eslint`, and `minimatch` to patched compatible releases; regenerate the lockfile and rerun `npm audit`. Keep development tooling out of production runtime images where feasible. Review breaking-version changes before applying fixes.

### F-09 — Public database health route leaks database metadata and raw errors

**Severity:** Low  
**CWE:** CWE-209 (Generation of Error Message Containing Sensitive Information), CWE-497 (Exposure of Sensitive System Information)  
**OWASP:** A05:2025 Security Misconfiguration; API8:2023 Security Misconfiguration

**Evidence:** Unauthenticated [app/api/test-db/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/test-db/route.ts:4) returns `current_database()` at lines 6–11 and sends raw database error messages in its 500 response at lines 12–16.

**Scenario:** An external caller can learn the database name and, during connection/configuration failures, receive internal driver or infrastructure details useful for reconnaissance.

**Recommendation:** Remove this endpoint from production or protect it with an operational health-check identity. Return a generic status externally and keep detailed errors in access-controlled logs.

### F-10 — Cron route is open when its secret is absent; query-string secrets are accepted

**Severity:** Needs validation (no severity assigned until production env is checked)  
**CWE:** CWE-306 (Missing Authentication for Critical Function), CWE-598 (Sensitive Query String Parameter)  
**OWASP:** A01:2025 Broken Access Control; API2:2023 Broken Authentication

**Evidence:** [app/api/cron/order-status/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/cron/order-status/route.ts:18) returns authorized when `CRON_SECRET` is absent (lines 21–24). It also accepts `?key=` at lines 39–45. The route calls provider order synchronization at line 68.

**Scenario:** If production omits the secret, anyone can trigger synchronization work and status/refund updates. If the secret is placed in a query parameter, URL access logs or monitoring can retain it. Production environment values and external scheduler controls were unavailable.

**Recommendation:** Fail closed in production when the secret is missing, keep any development-only bypass explicit, and require an authorization header rather than a query parameter. Confirm the production scheduler sends the configured secret and rotate it if it was ever placed in URLs.

### F-11 — Payment provider callback host can be derived from request headers

**Severity:** Needs validation (depends on canonical URL environment configuration)  
**CWE:** CWE-346 (Origin Validation Error), CWE-444 (Inconsistent Interpretation of HTTP Requests)  
**OWASP:** A05:2025 Security Misconfiguration; API8:2023 Security Misconfiguration

**Evidence:** When `NEXT_PUBLIC_APP_URL` is absent, [app/api/pay/[uuid]/select-coin/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/pay/[uuid]/select-coin/route.ts:58) builds the Cryptomus callback from request `Origin`/`Host` (lines 58–63). The merchant invoice creation route has the same fallback at [app/api/v1/gateway/invoices/create/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/v1/gateway/invoices/create/route.ts:92). The member deposit route additionally uses forwarded host/proto at [app/api/member/payment/cryptomus/route.ts](/Volumes/Project/NextJs/sociolizy-master/app/api/member/payment/cryptomus/route.ts:185).

**Scenario:** If canonical app URL configuration is missing and the deployment forwards attacker-controlled host/origin headers, a generated invoice can register a callback to an attacker-controlled domain. Provider callbacks then fail to reach the application, which can explain stuck or expired invoices; callback payload exposure depends on provider behavior and resulting destination. The live env/proxy configuration was not available, so production exploitability is unverified.

**Recommendation:** Require a configured canonical HTTPS base URL for all payment flows. Do not use `Origin`, `Host`, or forwarded headers to construct trusted callback/return URLs. Allow only a fixed callback path on the configured origin and validate it before sending to the provider.

### F-12 — Production cloud/security controls are not verifiable from repository

**Severity:** Needs validation (no source-confirmed vulnerability assigned)  
**CWE:** Not assigned; deployment evidence required  
**OWASP:** A02:2025 Security Misconfiguration; A06:2025 Software Supply Chain Failures

**Evidence:** No deployment IaC, Dockerfile, Vercel project config, CI workflow, or production environment file was present in the reviewed project tree. `.env` files and cloud provider settings were not accessible. The repository therefore cannot establish secret storage/rotation, database network restrictions, production dependency installation mode, WAF/rate limiting, TLS/security headers, preview-deployment access, backup policy, or webhook proxy-header handling.

**Recommendation:** Verify production deployment settings independently: set high-entropy required secrets, restrict DB/network egress and ingress, disable public preview access where appropriate, enable TLS and security headers, configure rate limits for login/register/password reset/deposit flows, and ensure provider callbacks use the canonical HTTPS URL. Do not treat absence of IaC in this repository as proof that controls are absent in the hosting platform.

## API Security Top 10 coverage

| API Security Top 10 (2023) | Result |
|---|---|
| API1 Broken Object Level Authorization | No broad cross-user IDOR confirmed in reviewed member deposit/order/ticket/merchant paths. Public ticket realtime channels are covered by F-02; deployment auth remains a limit. |
| API2 Broken Authentication | F-01, F-05, F-10. Login/reset/register rate limiting could not be verified against external edge controls (F-12). |
| API3 Broken Object Property Level Authorization | F-02 (overexposed event fields), F-07 (client-selected payment property not server-authorized). |
| API4 Unrestricted Resource Consumption | Application-level rate limits were not found for several auth/payment functions; external rate limiting is unverified (F-12). |
| API5 Broken Function Level Authorization | Admin API prefix is role-gated by middleware; no member route that directly grants Admin-only balance mutation was confirmed in reviewed routes. F-01 undermines the central role check under fallback configuration. |
| API6 Unrestricted Access to Sensitive Business Flows | F-03 and F-04. |
| API7 Server Side Request Forgery | F-06. |
| API8 Security Misconfiguration | F-09 to F-12. |
| API9 Improper Inventory Management | No stale API versions/inventory artifact was present; not independently validated against production routing. |
| API10 Unsafe Consumption of APIs | Provider calls use fixed Cryptomus URLs and timeouts in reviewed paths. Full external provider response/contract validation was not dynamically tested. |

## OWASP Top 10 coverage

| OWASP Top 10 (2025) | Result |
|---|---|
| A01 Broken Access Control | F-01, F-02, F-07, F-10. Middleware protects the admin route namespace; it cannot protect public Pusher channels. |
| A02 Security Misconfiguration | F-09 to F-12; production configuration unavailable. |
| A03 Software Supply Chain Failures | F-08. |
| A04 Cryptographic Failures | F-01. No committed production credential was confirmed in the reviewed snapshot. |
| A05 Injection | No confirmed SQL/command injection source path found in reviewed search; Prisma parameterized calls are prevalent. Limited static review is not a proof of absence. |
| A06 Insecure Design | F-03, F-04, and weak callback trust in F-11. |
| A07 Authentication Failures | F-01, F-05, F-10. |
| A08 Software/Data Integrity Failures | Current deposit callback validates Cryptomus signature and uses a transactional once-only credit path; retain this control. No other confirmed integrity finding beyond the listed financial races. |
| A09 Logging and Alerting Failures | No alerting/retention configuration was present; operational verification required. Raw errors from F-09. |
| A10 Mishandling of Exceptional Conditions | F-06 and payment callback host fallback F-11; database error disclosure in F-09. |

## Cloud and infrastructure review

Repository inspection found no IaC or deployment manifest to assess least-privilege IAM, network rules, database exposure, storage ACLs, edge configuration, or preview deployment controls. No live provider account/configuration was connected. This is a coverage limitation, not a finding that those controls are absent. Production validation points are listed in F-10–F-12.

## AI risk assessment

The project includes a Gemini-based service-description generator in `lib/service-desc-generator.ts`, invoked by admin API routes. It is a bounded text-generation feature; source review found no autonomous agent loop, tool execution, MCP integration, or direct model-controlled money movement. The routes are under the admin API namespace and therefore depend on the central session authorization in F-01. Generated text is presented as content; no model-driven access decision was found.

Residual risks are prompt injection through admin-supplied service metadata, misleading/hallucinated descriptions, and possible sensitive data inclusion in prompts or provider logs. These are limited by the current feature scope but should be addressed with input minimization, output review, admin-only authorization, and documented retention controls. No live model requests or prompt-injection exercises were performed; no separate AI vulnerability with a demonstrated exploit path is assigned.

## Deposit-flow review and operator follow-up

In the reviewed snapshot:

- `app/api/payment/cryptomus/webhook/route.ts` requires a configured payment key and valid Cryptomus signature, accepts a fixed status set, and rejects invoice amount mismatches.
- `lib/cryptomus-deposit-update.ts` uses a database transaction and compare-and-set update before incrementing the user's balance, preventing duplicate credit from concurrent callback/sync updates.
- Member sync verifies ownership of the transaction and queries Cryptomus using server-side credentials; the invoice endpoint also scopes transaction lookup to the logged-in member.
- Deposit creation builds callback/return URLs from forwarded headers when no canonical app URL is configured (F-11). This is a plausible cause for callbacks not arriving and invoices remaining pending/expiring, but production config/provider delivery logs are needed to verify it.

To diagnose “all deposits expired,” inspect a redacted production sample: the stored `url_callback`, app base URL variables, proxy forwarded headers, Cryptomus callback delivery/result, transaction creation time/status history, and webhook logs. Do not share payment keys or full signed payloads in an issue tracker.

## Coverage and limitations

- Source/config audit covered the checked-in/worktree project paths and approximately 60 route handlers, with focused tracing of auth, member/API order charging, merchant withdrawal, Cryptomus deposit/webhook, checkout, callback, realtime, and AI flows.
- SCA used npm audit against the existing lockfile and `npm ls` dependency paths. It reported 11 advisories; npm did not modify the lockfile.
- No local secret-scanning binary was installed. Repository filename searches found no environment file or common IaC/deployment manifest in the project tree; no credential value was printed or verified through external secret services.
- No runtime, browser, concurrency, dependency execution, penetration test, external provider, cloud control-plane, or production-log verification was performed.
- The checkout/payment/provider behavior and all deployment-dependent findings should be revalidated after configuration evidence is available.

## Recommended remediation order

1. Remove the session-secret fallback, provision/rotate the secret, and invalidate sessions (F-01).
2. Move sensitive Pusher events to authenticated private channels and reduce payload fields (F-02).
3. Make order and payout balance reservations conditional and atomic; add idempotency and rollback/reconciliation (F-03, F-04).
4. Add server-side session revocation/current-role checks, then harden callback URL egress validation (F-05, F-06).
5. Enforce server-side coin policy, harden diagnostics, and review/upgrade dependency advisories (F-07–F-09).
6. Validate production secrets, canonical callback URL, proxy behavior, rate limits, and cloud/network controls (F-10–F-12).

## Remediation status (2026-12-03)

**Regression reassessment:** this table records the remediation snapshot from 2026-12-03 and is historical. The current worktree was reassessed on 2026-12-04; see [SECURITY_REGRESSION_REPORT.md](/Volumes/Project/NextJs/sociolizy-master/SECURITY_REGRESSION_REPORT.md) for current evidence and status. The reassessment found two payment-selection regressions (F-R1 and F-R2) introduced after the prior snapshot. The worktree is dirty, and these findings are not attributed to a specific commit without a clean baseline.

The code changes after the audit address the source findings as follows:

| Finding | Status |
|---|---|
| F-01 | Fixed in code: removed the hard-coded fallback; authentication fails closed unless `SESSION_SECRET` is at least 32 bytes. Production must provide the secret. |
| F-02 | Fixed in code: realtime events now use private channels and `/api/pusher/auth` checks the current user, role, session version, and ticket ownership. |
| F-03 | Fixed in code: both web and API-key order flows atomically reserve balance before provider submission and release the reservation on an explicit provider rejection. |
| F-04 | Fixed in code: payout reservations and withdrawal creation are transactional; completion/failure transitions use compare-and-set updates so repeated callbacks do not settle the wallet twice. |
| F-05 | Fixed in code: Next.js `proxy.ts` checks the database user, current role, and session version; password/role changes increment the version. Existing browser sessions without the version claim must sign in again. |
| F-06 | Fixed in code: webhook delivery uses HTTPS only, resolves and pins public IP addresses, blocks private/special ranges, revalidates redirect destinations, and caps response size. |
| F-07 | Fixed in code: checkout validates the requested currency/network against both merchant and global allowlists. |
| F-08 | Fixed in the dependency tree: the lockfile and installed dependencies now resolve patched transitive packages; the final `npm audit --json` reported 0 vulnerabilities. Prisma's pinned `effect` dependency is overridden to patched `effect` 3.22.6. |
| F-09 | Fixed in code: the health endpoint no longer returns database identity or raw driver errors. |
| F-10 | Fixed in code: production cron requests fail closed without `CRON_SECRET`; query-string secret authentication was removed. |
| F-11 | Fixed in code: payment callback URLs require configured HTTPS `APP_URL`/`NEXT_PUBLIC_APP_URL` and no longer derive from request headers. Correct production values still need operator configuration. |
| F-12 | Still requires deployment-side validation: production secrets, cloud/network controls, edge rate limits, preview access, backups, and security headers cannot be verified or changed from this repository. |

During remediation, review of the merchant payment webhook found an additional duplicate-callback race: repeated signed `paid` callbacks could credit the merchant wallet more than once. The handler now verifies the invoice amount and atomically changes the transaction status and credits the wallet once in one database transaction.

No application tests or builds were run. Static diff checks completed, and dependency advisories were rechecked against npm after installation.
