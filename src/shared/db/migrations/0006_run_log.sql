CREATE TABLE "run_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"session_log_id" uuid NOT NULL,
	"distance_km" double precision NOT NULL,
	"duration_seconds" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "run_log_one_per_session" UNIQUE("session_log_id"),
	CONSTRAINT "run_log_distance_valid" CHECK ("run_log"."distance_km" > 0),
	CONSTRAINT "run_log_duration_valid" CHECK ("run_log"."duration_seconds" > 0)
);
--> statement-breakpoint
ALTER TABLE "run_log" ADD CONSTRAINT "run_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "run_log" ADD CONSTRAINT "run_log_session_log_id_session_log_id_fk" FOREIGN KEY ("session_log_id") REFERENCES "public"."session_log"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "run_log_user_idx" ON "run_log" USING btree ("user_id");