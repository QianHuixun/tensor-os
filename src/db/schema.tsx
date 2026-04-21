import { 
  pgTable, 
  text, 
  integer, 
  boolean, 
  timestamp, 
  jsonb, 
  interval, 
  uuid, 
  smallint,
  bigint,
  varchar,
  check,
  index
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { sql } from "drizzle-orm";

// 表定义
export const pipelines = pgTable("pipelines", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  modalityId: text("modality_id").notNull(),
  color: text("color").notNull(),
  hideInModels: boolean("hide_in_models").default(false),
  hideInDatasets: boolean("hide_in_datasets").default(false),
  checkInterval: interval("check_interval").default(sql`'24:00:00'::interval`),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  checkSchedule: timestamp("check_schedule", { withTimezone: true }),
}, (table) => ({
  colorCheck: check("color_check", sql`${table.color} = ANY (ARRAY['blue'::text, 'green'::text, 'indigo'::text, 'orange'::text, 'red'::text, 'yellow'::text])`),
}));

export const modalities = pgTable("modalities", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
});

export const models = pgTable("models", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  pipelineId: text("pipeline_id").notNull(),
  modalityId: text("modality_id").notNull(),
  rank: integer("rank"),
  authorData: jsonb("author_data"),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
  downloads: integer("downloads").default(0),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  lastModified: timestamp("last_modified", { withTimezone: true }),
});

export const apiAuditLog = pgTable("api_audit_log", {
  id: bigint("id", { mode: "number" }).primaryKey().default(sql`nextval('api_audit_log_id_seq'::regclass)`),
  userEmail: text("user_email"),
  orgId: text("org_id"),
  requestId: varchar("request_id").notNull(),
  userId: varchar("user_id"),
  clientIp: varchar("client_ip").notNull(),
  userAgent: varchar("user_agent"),
  httpMethod: varchar("http_method").notNull(),
  apiPath: varchar("api_path").notNull(),
  requestParams: jsonb("request_params"),
  requestHeaders: jsonb("request_headers"),
  requestBody: text("request_body"),
  responseStatus: smallint("response_status").notNull(),
  responseHeaders: jsonb("response_headers"),
  responseBody: text("response_body"),
  errorMessage: text("error_message"),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  durationMs: integer("duration_ms").notNull(),
  isSuccess: boolean("is_success").notNull(),
}, (table) => ({
  durationMsCheck: check("duration_ms_check", sql`${table.durationMs} >= 0`),
}));

export const dockerImages = pgTable("docker_images", {
  id: uuid("id").primaryKey().default(sql`uuid_generate_v4()`),
  name: text("name").notNull(),
  repository: text("repository").notNull(),
  description: text("description"),
  tags: jsonb("tags"),
  isActive: boolean("is_active").default(true),
  checkInterval: interval("check_interval").default(sql`'24:00:00'::interval`),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  checkSchedule: timestamp("check_schedule", { withTimezone: true }),
});

export const envs = pgTable("envs", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  orgId: varchar("org_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  name: varchar("name").default("dev"),
  displayName: varchar("display_name").default("Development"),
  clusterEnrollKey: uuid("cluster_enroll_key").default(sql`gen_random_uuid()`),
});

export const imageVersions = pgTable("image_versions", {
  id: uuid("id").primaryKey().default(sql`uuid_generate_v4()`),
  imageId: uuid("image_id"),
  version: text("version").notNull(),
  digest: text("digest"),
  isLatest: boolean("is_latest"),
  releaseDate: timestamp("release_date", { withTimezone: true }),
  detectedAt: timestamp("detected_at", { withTimezone: true }).defaultNow(),
});

export const onboarding = pgTable("onboarding", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  creator: varchar("creator"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  clusterName: varchar("cluster_name"),
  envId: bigint("env_id", { mode: "number" }).unique(),
  state: varchar("state").default(""),
});

export const versionCheckTasks = pgTable("version_check_tasks", {
  id: uuid("id").primaryKey().default(sql`uuid_generate_v4()`),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  status: text("status"),
  errorLog: text("error_log"),
  checkedImagesCount: integer("checked_images_count"),
  newVersionsFound: integer("new_versions_found"),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  statusCheck: check("status_check", sql`${table.status} = ANY (ARRAY['pending'::text, 'success'::text, 'failed'::text])`),
}));

// 外键关系
export const modelsRelations = relations(models, ({ one }) => ({
  pipeline: one(pipelines, {
    fields: [models.pipelineId],
    references: [pipelines.id],
  }),
  modality: one(modalities, {
    fields: [models.modalityId],
    references: [modalities.id],
  }),
}));

export const pipelinesRelations = relations(pipelines, ({ many }) => ({
  models: many(models),
}));

export const modalitiesRelations = relations(modalities, ({ many }) => ({
  models: many(models),
}));

export const dockerImagesRelations = relations(dockerImages, ({ many }) => ({
  imageVersions: many(imageVersions),
}));

export const imageVersionsRelations = relations(imageVersions, ({ one }) => ({
  dockerImage: one(dockerImages, {
    fields: [imageVersions.imageId],
    references: [dockerImages.id],
  }),
}));

export const envsRelations = relations(envs, ({ one }) => ({
  onboarding: one(onboarding, {
    fields: [envs.id],
    references: [onboarding.envId],
  }),
}));

export const onboardingRelations = relations(onboarding, ({ one }) => ({
  env: one(envs, {
    fields: [onboarding.envId],
    references: [envs.id],
  }),
}));

// Better Auth 表定义
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// Better Auth 关系定义
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// 收藏表定义
export const favorites = pgTable(
  "favorites",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url").notNull(),
    icon: text("icon"),
    category: text("category").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("favorites_userId_idx").on(table.userId),
    index("favorites_url_idx").on(table.url),
  ]
);

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(user, {
    fields: [favorites.userId],
    references: [user.id],
  }),
}));

// 模型仓库表定义
export const modelRepo = pgTable("model_repo", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull().default(0),
  fileUrl: text("file_url"),
  fileKey: text("file_key"),
  status: text("status").notNull().default("已上传"),
  baseModel: text("base_model").notNull().default("-"),
  source: text("source").notNull(),
  uploadType: text("upload_type").notNull(), // "local" | "link"
  uploadMode: text("upload_mode"), // "file" | "folder"
  files: jsonb("files"), // 存储文件数组，用于文件夹上传
  giteaRepo: jsonb("gitea_repo"),
  fineTuningTaskId: text("fine_tuning_task_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const datasets = pgTable("datasets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  dataFormat: text("data_format").notNull(),
  latestVersion: text("latest_version").notNull(),
  dataVolume: integer("data_volume").notNull().default(0),
  updateTime: text("update_time").notNull(),
  createTime: text("create_time").notNull(),
  creator: text("creator").notNull(),
  description: text("description").notNull().default(""),
  files: jsonb("files"),
  uploadType: text("upload_type"),
  publicLink: text("public_link"),
  giteaRepo: jsonb("gitea_repo"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const datasetVersions = pgTable(
  "dataset_versions",
  {
    id: text("id").primaryKey(),
    datasetId: text("dataset_id")
      .notNull()
      .references(() => datasets.id, { onDelete: "cascade" }),
    version: text("version").notNull(),
    description: text("description").notNull().default(""),
    files: jsonb("files"),
    uploadType: text("upload_type").notNull(),
    publicLink: text("public_link"),
    commitHash: text("commit_hash"),
    createTime: text("create_time").notNull(),
    updateTime: text("update_time"),
    giteaRepo: jsonb("gitea_repo"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("dataset_versions_datasetId_idx").on(table.datasetId),
    index("dataset_versions_version_idx").on(table.version),
  ],
);

export const datasetsRelations = relations(datasets, ({ many }) => ({
  versions: many(datasetVersions),
}));

export const datasetVersionsRelations = relations(datasetVersions, ({ one }) => ({
  dataset: one(datasets, {
    fields: [datasetVersions.datasetId],
    references: [datasets.id],
  }),
}));

export const fineTuningTasks = pgTable(
  "fine_tuning_tasks",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    status: text("status").notNull().default("pending"),
    trainingType: text("training_type").notNull().default("sft"),
    modelSource: text("model_source").notNull().default("custom"),
    baseModelId: text("base_model_id").notNull(),
    baseModelSnapshot: jsonb("base_model_snapshot").notNull(),
    trainingMethod: text("training_method").notNull(),
    parameters: jsonb("parameters").notNull(),
    trainingDatasets: jsonb("training_datasets").notNull(),
    validationSetType: text("validation_set_type").notNull(),
    validationSplitPercent: integer("validation_split_percent"),
    validationDatasets: jsonb("validation_datasets"),
    outputModelName: text("output_model_name").notNull(),
    artifactModelId: text("artifact_model_id"),
    progress: integer("progress").notNull().default(0),
    runnerType: text("runner_type").notNull().default("mock"),
    runnerJobId: text("runner_job_id"),
    errorMessage: text("error_message"),
    createdBy: text("created_by").notNull(),
    createdByName: text("created_by_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    index("fine_tuning_tasks_status_idx").on(table.status),
    index("fine_tuning_tasks_createdBy_idx").on(table.createdBy),
    index("fine_tuning_tasks_createdAt_idx").on(table.createdAt),
  ],
);

export const fineTuningLogs = pgTable(
  "fine_tuning_logs",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => fineTuningTasks.id, { onDelete: "cascade" }),
    level: text("level").notNull().default("info"),
    message: text("message").notNull(),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("fine_tuning_logs_taskId_idx").on(table.taskId),
    index("fine_tuning_logs_createdAt_idx").on(table.createdAt),
  ],
);

export const fineTuningTasksRelations = relations(fineTuningTasks, ({ many }) => ({
  logs: many(fineTuningLogs),
}));

export const fineTuningLogsRelations = relations(fineTuningLogs, ({ one }) => ({
  task: one(fineTuningTasks, {
    fields: [fineTuningLogs.taskId],
    references: [fineTuningTasks.id],
  }),
}));
