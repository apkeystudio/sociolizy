CREATE TABLE "mobile_deposit_idempotency" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "idempotency_key" VARCHAR(64) NOT NULL,
    "fingerprint" VARCHAR(64) NOT NULL,
    "order_id" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'processing',
    "create_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "update_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "mobile_deposit_idempotency_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "mobile_deposit_idempotency_order_id_key" ON "mobile_deposit_idempotency"("order_id");
CREATE UNIQUE INDEX "mobile_deposit_idempotency_user_id_idempotency_key_key" ON "mobile_deposit_idempotency"("user_id", "idempotency_key");
CREATE INDEX "mobile_deposit_idempotency_status_update_at_idx" ON "mobile_deposit_idempotency"("status", "update_at");
