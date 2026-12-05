CREATE TABLE "mobile_rate_limit" (
    "key_hash" VARCHAR(64) NOT NULL,
    "window_started_at" TIMESTAMPTZ(6) NOT NULL,
    "hits" INTEGER NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "mobile_rate_limit_pkey" PRIMARY KEY ("key_hash")
);

CREATE INDEX "mobile_rate_limit_expires_at_idx" ON "mobile_rate_limit"("expires_at");
