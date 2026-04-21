ALTER TABLE "model_repo" ADD COLUMN "fine_tuning_task_id" text;--> statement-breakpoint
ALTER TABLE "model_repo" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
CREATE TABLE "fine_tuning_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"training_type" text DEFAULT 'sft' NOT NULL,
	"model_source" text DEFAULT 'custom' NOT NULL,
	"base_model_id" text NOT NULL,
	"base_model_snapshot" jsonb NOT NULL,
	"training_method" text NOT NULL,
	"parameters" jsonb NOT NULL,
	"training_datasets" jsonb NOT NULL,
	"validation_set_type" text NOT NULL,
	"validation_split_percent" integer,
	"validation_datasets" jsonb,
	"output_model_name" text NOT NULL,
	"artifact_model_id" text,
	"progress" integer DEFAULT 0 NOT NULL,
	"runner_type" text DEFAULT 'mock' NOT NULL,
	"runner_job_id" text,
	"error_message" text,
	"created_by" text NOT NULL,
	"created_by_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fine_tuning_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"task_id" text NOT NULL,
	"level" text DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fine_tuning_logs" ADD CONSTRAINT "fine_tuning_logs_task_id_fine_tuning_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."fine_tuning_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fine_tuning_tasks_status_idx" ON "fine_tuning_tasks" USING btree ("status");--> statement-breakpoint
CREATE INDEX "fine_tuning_tasks_createdBy_idx" ON "fine_tuning_tasks" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "fine_tuning_tasks_createdAt_idx" ON "fine_tuning_tasks" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "fine_tuning_logs_taskId_idx" ON "fine_tuning_logs" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "fine_tuning_logs_createdAt_idx" ON "fine_tuning_logs" USING btree ("created_at");
