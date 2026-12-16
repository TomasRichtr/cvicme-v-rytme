CREATE TABLE "checkout_refund" (
	"event_id" text PRIMARY KEY NOT NULL,
	"adjustment_id" text NOT NULL,
	"transaction_id" text NOT NULL,
	"status" text NOT NULL,
	"type" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_refund_adjustment_status_idx" ON "checkout_refund" USING btree ("adjustment_id","status");--> statement-breakpoint
CREATE INDEX "checkout_refund_transaction_idx" ON "checkout_refund" USING btree ("transaction_id");