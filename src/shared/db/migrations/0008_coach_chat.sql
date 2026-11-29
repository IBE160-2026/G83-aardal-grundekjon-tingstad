CREATE TABLE "coach_message" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"request_id" uuid,
	"status" text,
	"reply_to_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "coach_message_one_reply" UNIQUE("reply_to_id"),
	CONSTRAINT "coach_message_one_per_request" UNIQUE("user_id","request_id"),
	CONSTRAINT "coach_message_role_valid" CHECK ("coach_message"."role" IN ('user', 'coach')),
	CONSTRAINT "coach_message_status_valid" CHECK ("coach_message"."status" IS NULL OR "coach_message"."status" IN ('pending', 'answered', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "coach_usage" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "coach_usage_user_id_day_pk" PRIMARY KEY("user_id","day"),
	CONSTRAINT "coach_usage_count_valid" CHECK ("coach_usage"."count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "coach_message" ADD CONSTRAINT "coach_message_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_message" ADD CONSTRAINT "coach_message_reply_to_id_coach_message_id_fk" FOREIGN KEY ("reply_to_id") REFERENCES "public"."coach_message"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_usage" ADD CONSTRAINT "coach_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "coach_message_user_created_idx" ON "coach_message" USING btree ("user_id","created_at");