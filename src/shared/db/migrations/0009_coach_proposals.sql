CREATE TABLE "plan_day_exclusion" (
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_day_exclusion_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
CREATE TABLE "change_proposal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"message_id" uuid NOT NULL,
	"status" text NOT NULL,
	"changes" jsonb NOT NULL,
	"lines" jsonb NOT NULL,
	"base_week_id" uuid,
	"base_version" smallint,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "change_proposal_one_per_message" UNIQUE("message_id"),
	CONSTRAINT "change_proposal_status_valid" CHECK ("change_proposal"."status" IN ('pending', 'approved', 'rejected', 'stale', 'discarded'))
);
--> statement-breakpoint
ALTER TABLE "plan_day_exclusion" ADD CONSTRAINT "plan_day_exclusion_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_proposal" ADD CONSTRAINT "change_proposal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_proposal" ADD CONSTRAINT "change_proposal_message_id_coach_message_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."coach_message"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_proposal" ADD CONSTRAINT "change_proposal_base_week_id_plan_week_id_fk" FOREIGN KEY ("base_week_id") REFERENCES "public"."plan_week"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "change_proposal_user_idx" ON "change_proposal" USING btree ("user_id");