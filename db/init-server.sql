CREATE SEQUENCE api_audit_log_id_seq;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE pipelines (
  id text NOT NULL,
  name text NOT NULL,
  modality_id text NOT NULL,
  color text NOT NULL CHECK (color = ANY (ARRAY['blue'::text, 'green'::text, 'indigo'::text, 'orange'::text, 'red'::text, 'yellow'::text])),
  hide_in_models boolean DEFAULT false,
  hide_in_datasets boolean DEFAULT false,
  check_interval interval DEFAULT '24:00:00'::interval,
  last_checked_at timestamp with time zone,
  check_schedule timestamp with time zone,
  CONSTRAINT pipelines_pkey PRIMARY KEY (id)
);

CREATE TABLE modalities (
  id text NOT NULL,
  label text NOT NULL,
  CONSTRAINT modalities_pkey PRIMARY KEY (id)
);
CREATE TABLE models (
  id text NOT NULL,
  name text NOT NULL,
  pipeline_id text NOT NULL,
  modality_id text NOT NULL,
  rank integer,
  author_data jsonb,
  updated_at timestamp with time zone,
  downloads integer DEFAULT 0,
  likes integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  last_modified timestamp with time zone,
  CONSTRAINT models_pkey PRIMARY KEY (id),
  CONSTRAINT models_modality_id_fkey FOREIGN KEY (modality_id) REFERENCES modalities(id),
  CONSTRAINT models_pipeline_id_fkey FOREIGN KEY (pipeline_id) REFERENCES pipelines(id)
);

CREATE TABLE api_audit_log (
  user_email text,
  org_id text,
  request_id character varying NOT NULL,
  user_id character varying,
  client_ip character varying NOT NULL,
  user_agent character varying,
  http_method character varying NOT NULL,
  api_path character varying NOT NULL,
  request_params jsonb,
  request_headers jsonb,
  request_body text,
  response_status smallint NOT NULL,
  response_headers jsonb,
  response_body text,
  error_message text,
  start_time timestamp with time zone NOT NULL,
  duration_ms integer NOT NULL CHECK (duration_ms >= 0),
  is_success boolean NOT NULL,
  id bigint NOT NULL DEFAULT nextval('api_audit_log_id_seq'::regclass),
  CONSTRAINT api_audit_log_pkey PRIMARY KEY (id)
);
CREATE TABLE docker_images (
  name text NOT NULL,
  repository text NOT NULL,
  description text,
  tags jsonb,
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  is_active boolean DEFAULT true,
  check_interval interval DEFAULT '24:00:00'::interval,
  created_at timestamp with time zone DEFAULT now(),
  last_checked_at timestamp with time zone,
  check_schedule timestamp with time zone,
  CONSTRAINT docker_images_pkey PRIMARY KEY (id)
);
CREATE TABLE envs (
  org_id character varying NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name character varying DEFAULT 'dev'::character varying,
  display_name character varying DEFAULT 'Development'::character varying,
  cluster_enroll_key uuid DEFAULT gen_random_uuid(),
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  CONSTRAINT envs_pkey PRIMARY KEY (id)
);
CREATE TABLE image_versions (
  image_id uuid,
  version text NOT NULL,
  digest text,
  is_latest boolean,
  release_date timestamp with time zone,
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  detected_at timestamp with time zone DEFAULT now(),
  CONSTRAINT image_versions_pkey PRIMARY KEY (id),
  CONSTRAINT image_versions_image_id_fkey FOREIGN KEY (image_id) REFERENCES docker_images(id)
);

CREATE TABLE onboarding (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  creator character varying,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  cluster_name character varying,
  env_id bigint UNIQUE,
  state character varying DEFAULT ''::character varying,
  CONSTRAINT onboarding_pkey PRIMARY KEY (id),
  CONSTRAINT onboarding_env_id_fkey FOREIGN KEY (env_id) REFERENCES envs(id)
);
CREATE TABLE version_check_tasks (
  finished_at timestamp with time zone,
  status text CHECK (status = ANY (ARRAY['pending'::text, 'success'::text, 'failed'::text])),
  error_log text,
  checked_images_count integer,
  new_versions_found integer,
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  started_at timestamp with time zone DEFAULT now(),
  CONSTRAINT version_check_tasks_pkey PRIMARY KEY (id)
);

CREATE TABLE model_repo (
  id text NOT NULL,
  name text NOT NULL,
  file_name text NOT NULL,
  file_size integer NOT NULL DEFAULT 0,
  file_url text,
  file_key text,
  status text NOT NULL DEFAULT '已上传',
  base_model text NOT NULL DEFAULT '-',
  source text NOT NULL,
  upload_type text NOT NULL,
  upload_mode text,
  files jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT model_repo_pkey PRIMARY KEY (id)
);