# Mobile API Production Security Design

## Intent

Harden `/api/mobile/v1` against credential guessing, reset-email abuse, registration abuse, and oversized/malformed request bodies while preserving the current PostgreSQL/Prisma stack.

## Scope

- Add a shared PostgreSQL fixed-window limiter for mobile login, forgot-password, and registration, with IP and normalized account/email keys where available.
- Enforce a consistent 15-character minimum and bcrypt's 72-byte UTF-8 maximum on all password creation/reset/change flows.
- Add a bounded JSON reader for the sensitive mobile auth endpoints.
- Document limits and HTTP 429 behavior in `MOBILE-API-DOC.MD`.

## Approaches

- PostgreSQL-backed fixed windows: shared across instances and uses existing infrastructure; chosen because PostgreSQL is already configured and the user selected it.
- Managed Redis: better suited to high-volume ephemeral counters but requires new infrastructure and secrets.
- Per-process memory: rejected because counters reset on deploy and do not coordinate across production instances.

## Design

Store only HMAC-hashed rate-limit keys in PostgreSQL. Use an atomic upsert to increment the active fixed window and return a retry interval; fail closed if the limiter cannot reach the database. Apply independent IP and account/email buckets, with conservative limits, and return `429` plus `Retry-After`. Enforce password length by Unicode code points (minimum 15) and UTF-8 byte length (maximum 72 for bcrypt). Reject non-JSON, malformed, and oversized auth payloads before business logic.

## Constraints and non-goals

- No new runtime dependency or external service.
- Keep password hashing on bcryptjs and reject inputs bcrypt would truncate.
- This source change cannot establish which proxy header is trustworthy; production deployment must provide a sanitized client IP header or equivalent edge rate limiting.
- Does not claim to stop volumetric DDoS; platform/WAF protections remain deployment controls.
