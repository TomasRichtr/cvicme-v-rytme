CREATE TABLE "tag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_tag" (
	"workout_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "workout_tag_workout_id_tag_id_pk" PRIMARY KEY("workout_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "tag" ADD CONSTRAINT "tag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_tag" ADD CONSTRAINT "workout_tag_workout_id_workout_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workout"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_tag" ADD CONSTRAINT "workout_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tag_user_id_name_unique" ON "tag" USING btree ("user_id",lower("name"));--> statement-breakpoint
CREATE INDEX "workout_tag_tag_id_idx" ON "workout_tag" USING btree ("tag_id");