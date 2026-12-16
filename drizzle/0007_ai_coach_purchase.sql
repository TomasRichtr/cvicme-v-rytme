ALTER TABLE "checkout_order" ADD COLUMN "product" text DEFAULT 'pro' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "has_coach" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Existing Pro accounts keep the unlimited Coach access they already had.
UPDATE "user" SET "has_coach" = true WHERE "plan" = 'pro';
