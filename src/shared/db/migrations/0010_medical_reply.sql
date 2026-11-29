ALTER TABLE "coach_message" ADD COLUMN "kind" text DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE "coach_message" ADD COLUMN "swap_exercise" text;--> statement-breakpoint
ALTER TABLE "coach_message" ADD COLUMN "swap_answer" text;--> statement-breakpoint
ALTER TABLE "coach_message" ADD CONSTRAINT "coach_message_kind_valid" CHECK ("coach_message"."kind" IN ('text', 'medical'));--> statement-breakpoint
ALTER TABLE "coach_message" ADD CONSTRAINT "coach_message_swap_answer_valid" CHECK ("coach_message"."swap_answer" IS NULL OR "coach_message"."swap_answer" IN ('yes', 'no'));