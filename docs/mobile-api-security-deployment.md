# Mobile API Security Deployment

Before enabling the protected mobile authentication endpoints in production:

1. Apply the `mobile_rate_limit` migration with `prisma migrate deploy`.
2. Set `MOBILE_CLIENT_IP_HEADER` to the single-IP header that the trusted ingress/CDN overwrites on every request. The ingress must remove any client-supplied value for that header. Do not select `x-forwarded-for` unless the ingress guarantees the value is canonical and cannot be spoofed.
3. Set a random `RATE_LIMIT_SECRET` of at least 32 UTF-8 bytes. If omitted, the limiter uses `SESSION_SECRET`; changing either secret resets all active counters.
4. Confirm the ingress/WAF also has volumetric request protection. The application limiter protects auth actions, not network bandwidth or all public read endpoints.

The limiter intentionally returns `503` in production when the trusted client IP header is absent, malformed, or not configured, and when PostgreSQL is unavailable. This avoids silently running without the IP-based control.
