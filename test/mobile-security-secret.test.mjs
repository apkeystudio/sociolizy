import assert from "node:assert/strict";
import test from "node:test";

import { getRateLimitSecret } from "../lib/mobile-security-policy.ts";

test("rate limiting has no shared fallback secret when environment secrets are missing", () => {
  const priorRateSecret = process.env.RATE_LIMIT_SECRET;
  const priorSessionSecret = process.env.SESSION_SECRET;
  const priorNodeEnv = process.env.NODE_ENV;
  delete process.env.RATE_LIMIT_SECRET;
  delete process.env.SESSION_SECRET;
  process.env.NODE_ENV = "production";

  try {
    assert.equal(getRateLimitSecret(), null);
  } finally {
    if (priorRateSecret === undefined) delete process.env.RATE_LIMIT_SECRET;
    else process.env.RATE_LIMIT_SECRET = priorRateSecret;
    if (priorSessionSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = priorSessionSecret;
    if (priorNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = priorNodeEnv;
  }
});

test("rate limiting rejects secrets shorter than 32 UTF-8 bytes", () => {
  const priorRateSecret = process.env.RATE_LIMIT_SECRET;
  const priorSessionSecret = process.env.SESSION_SECRET;
  process.env.RATE_LIMIT_SECRET = "short";
  delete process.env.SESSION_SECRET;

  try {
    assert.equal(getRateLimitSecret(), null);
  } finally {
    if (priorRateSecret === undefined) delete process.env.RATE_LIMIT_SECRET;
    else process.env.RATE_LIMIT_SECRET = priorRateSecret;
    if (priorSessionSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = priorSessionSecret;
  }
});
