CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_audit_log" (
	"id" bigint PRIMARY KEY DEFAULT nextval('api_audit_log_id_seq'::regclass) NOT NULL,
	"user_email" text,
	"org_id" text,
	"request_id" varchar NOT NULL,
	"user_id" varchar,
	"client_ip" varchar NOT NULL,
	"user_agent" varchar,
	"http_method" varchar NOT NULL,
	"api_path" varchar NOT NULL,
	"request_params" jsonb,
	"request_headers" jsonb,
	"request_body" text,
	"response_status" smallint NOT NULL,
	"response_headers" jsonb,
	"response_body" text,
	"error_message" text,
	"start_time" timestamp with time zone NOT NULL,
	"duration_ms" integer NOT NULL,
	"is_success" boolean NOT NULL,
	CONSTRAINT "duration_ms_check" CHECK ("api_audit_log"."duration_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "docker_images" (
	"id" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"name" text NOT NULL,
	"repository" text NOT NULL,
	"description" text,
	"tags" jsonb,
	"is_active" boolean DEFAULT true,
	"check_interval" interval DEFAULT '24:00:00'::interval,
	"created_at" timestamp with time zone DEFAULT now(),
	"last_checked_at" timestamp with time zone,
	"check_schedule" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "envs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "envs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"org_id" varchar NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" varchar DEFAULT 'dev',
	"display_name" varchar DEFAULT 'Development',
	"cluster_enroll_key" uuid DEFAULT gen_random_uuid()
);
--> statement-breakpoint
CREATE TABLE "image_versions" (
	"id" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"image_id" uuid,
	"version" text NOT NULL,
	"digest" text,
	"is_latest" boolean,
	"release_date" timestamp with time zone,
	"detected_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "modalities" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "model_repo" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"file_name" text NOT NULL,
	"file_size" integer DEFAULT 0 NOT NULL,
	"file_url" text,
	"file_key" text,
	"status" text DEFAULT '已上传' NOT NULL,
	"base_model" text DEFAULT '-' NOT NULL,
	"source" text NOT NULL,
	"upload_type" text NOT NULL,
	"upload_mode" text,
	"files" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "models" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"pipeline_id" text NOT NULL,
	"modality_id" text NOT NULL,
	"rank" integer,
	"author_data" jsonb,
	"updated_at" timestamp with time zone,
	"downloads" integer DEFAULT 0,
	"likes" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"last_modified" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "onboarding" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "onboarding_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"creator" varchar,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cluster_name" varchar,
	"env_id" bigint,
	"state" varchar DEFAULT '',
	CONSTRAINT "onboarding_env_id_unique" UNIQUE("env_id")
);
--> statement-breakpoint
CREATE TABLE "pipelines" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"modality_id" text NOT NULL,
	"color" text NOT NULL,
	"hide_in_models" boolean DEFAULT false,
	"hide_in_datasets" boolean DEFAULT false,
	"check_interval" interval DEFAULT '24:00:00'::interval,
	"last_checked_at" timestamp with time zone,
	"check_schedule" timestamp with time zone,
	CONSTRAINT "color_check" CHECK ("pipelines"."color" = ANY (ARRAY['blue'::text, 'green'::text, 'indigo'::text, 'orange'::text, 'red'::text, 'yellow'::text]))
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "version_check_tasks" (
	"id" uuid PRIMARY KEY DEFAULT uuid_generate_v4() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text,
	"error_log" text,
	"checked_images_count" integer,
	"new_versions_found" integer,
	"started_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "status_check" CHECK ("version_check_tasks"."status" = ANY (ARRAY['pending'::text, 'success'::text, 'failed'::text]))
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");