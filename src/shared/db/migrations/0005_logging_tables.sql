CREATE TABLE "session_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"session_slot_id" uuid NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"effort" text,
	"note" text,
	"started_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_log_one_per_slot" UNIQUE("session_slot_id"),
	CONSTRAINT "session_log_status_valid" CHECK ("session_log"."status" IN ('in_progress', 'finished')),
	CONSTRAINT "session_log_effort_valid" CHECK ("session_log"."effort" IS NULL OR "session_log"."effort" IN ('easy', 'ok', 'hard'))
);
--> statement-breakpoint
CREATE TABLE "set_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"session_log_id" uuid NOT NULL,
	"exercise_id" text NOT NULL,
	"set_number" smallint NOT NULL,
	"load_kg" double precision,
	"reps" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "set_log_one_per_set" UNIQUE("session_log_id","exercise_id","set_number"),
	CONSTRAINT "set_log_reps_valid" CHECK ("set_log"."reps" >= 0),
	CONSTRAINT "set_log_load_valid" CHECK ("set_log"."load_kg" IS NULL OR "set_log"."load_kg" >= 0)
);
--> statement-breakpoint
ALTER TABLE "session_log" ADD CONSTRAINT "session_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_log" ADD CONSTRAINT "session_log_session_slot_id_session_slot_id_fk" FOREIGN KEY ("session_slot_id") REFERENCES "public"."session_slot"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "set_log" ADD CONSTRAINT "set_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "set_log" ADD CONSTRAINT "set_log_session_log_id_session_log_id_fk" FOREIGN KEY ("session_log_id") REFERENCES "public"."session_log"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "session_log_user_idx" ON "session_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "set_log_user_exercise_idx" ON "set_log" USING btree ("user_id","exercise_id");