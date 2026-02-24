CREATE TABLE "dataset_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"dataset_id" text NOT NULL,
	"version" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"files" jsonb,
	"upload_type" text NOT NULL,
	"public_link" text,
	"commit_hash" text,
	"create_time" text NOT NULL,
	"update_time" text,
	"gitea_repo" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "datasets" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"data_format" text NOT NULL,
	"latest_version" text NOT NULL,
	"data_volume" integer DEFAULT 0 NOT NULL,
	"update_time" text NOT NULL,
	"create_time" text NOT NULL,
	"creator" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"files" jsonb,
	"upload_type" text,
	"public_link" text,
	"gitea_repo" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "model_repo" ADD COLUMN "gitea_repo" jsonb;--> statement-breakpoint
ALTER TABLE "dataset_versions" ADD CONSTRAINT "dataset_versions_dataset_id_datasets_id_fk" FOREIGN KEY ("dataset_id") REFERENCES "public"."datasets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dataset_versions_datasetId_idx" ON "dataset_versions" USING btree ("dataset_id");--> statement-breakpoint
CREATE INDEX "dataset_versions_version_idx" ON "dataset_versions" USING btree ("version");