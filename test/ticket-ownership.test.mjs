import assert from "node:assert/strict";
import test from "node:test";

import { buildTicketLookupFilter } from "../lib/ticket-ownership.ts";

test("ticket lookup scopes member requests to the authenticated owner", () => {
  assert.deepEqual(
    buildTicketLookupFilter("TKT-123", "member-uuid"),
    { ticket_id: "TKT-123", user_uuid: "member-uuid" },
  );
});

test("admin ticket lookup can remain unscoped when no owner is supplied", () => {
  assert.deepEqual(
    buildTicketLookupFilter("TKT-123"),
    { ticket_id: "TKT-123" },
  );
});
