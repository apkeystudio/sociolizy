# Mobile API Production Security Implementation Plan

> **For agentic workers:** Inline execution. Follow the approved design at `docs/superpowers/specs/2026-12-04-mobile-api-production-security-design.md`.

**Goal:** Add persistent rate limits, bounded input parsing, and consistent strong password rules to sensitive account endpoints.

**Architecture:** Store atomic fixed-window counters in PostgreSQL through Prisma raw SQL. Share request validation and password policy helpers across mobile and web auth handlers.

**Tech Stack:** Next.js 16 Route Handlers, Prisma ORM 7, PostgreSQL, bcryptjs, Node test runner (tests not run unless requested).

**Spec:** `docs/superpowers/specs/2026-12-04-mobile-api-production-security-design.md`

## Global Constraints

- No new runtime dependency or external service.
- Rate limit keys stored in PostgreSQL are HMAC-hashed.
- Password minimum is 15 Unicode code points; maximum is 72 UTF-8 bytes.
- The limiter fails closed on database errors.
- Do not run tests or build unless the user asks for verification.

## Review Focus

- Missing or malformed proxy address: identity-based buckets still apply; deployment must configure trusted client IP extraction.
- Concurrent requests: one atomic upsert must count every request in a window.
- Very large JSON bodies: streaming reader stops at the configured byte limit.
- Unicode password: character minimum and bcrypt byte maximum are both enforced.
- PostgreSQL outage: sensitive actions return a generic service error without proceeding.

## Files

- Modify `prisma/schema.prisma`; add a migration for `mobile_rate_limit`.
- Create `lib/mobile-security.ts` for rate-limit, bounded JSON, and password-policy helpers.
- Modify mobile login, registration, forgot-password, account password update, and web registration/reset-password route handlers.
- Update `MOBILE-API-DOC.MD`.

## Tasks

### Task 1: Shared security helpers and persistent limiter

Implement `consumeMobileRateLimit({ key, limit, windowSeconds })` using HMAC-SHA256 and an atomic PostgreSQL upsert. Return allowed/retryAfterSeconds; clean expired rows opportunistically under an advisory transaction lock. Implement `readBoundedJson(request, maxBytes)` and `validatePassword(value)`.

### Task 2: Apply guards to auth routes

Apply IP and identity/email buckets before expensive work. Bound auth JSON bodies. Use shared password policy on register, password change, and reset. Keep generic account-recovery responses. Return 429 with `Retry-After`; return a generic 503 when rate-limit storage is unavailable.

### Task 3: Document the contract

Update the mobile API document with request size limit, password requirements, 429 response, and note that `x-api-app` identifies the client but is not a secret authentication factor.

### Task 4: Static review

Inspect the final diff and verify migration/schema correspondence and every affected route's guard ordering. Do not run tests/build without explicit request.
