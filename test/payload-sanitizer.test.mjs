import assert from "node:assert/strict";
import test from "node:test";

import { sanitizePayload } from "../lib/payload-sanitizer.ts";

test("sensitive values are fully redacted from persisted request and response payloads", () => {
  assert.deepEqual(
    sanitizePayload({
      key: "api-secret-123456",
      api_key: "smm_1234567890",
      payment_key: "cryptomus-payment-secret",
      sign: "signed-callback-value",
      Authorization: "Bearer token-value-123",
      nested: { password: "my-private-password" },
    }),
    {
      key: "[REDACTED]",
      api_key: "[REDACTED]",
      payment_key: "[REDACTED]",
      sign: "[REDACTED]",
      Authorization: "[REDACTED]",
      nested: { password: "[REDACTED]" },
    },
  );
});
