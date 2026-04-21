import { randomUUID } from "node:crypto"
import { and, asc, desc, eq } from "drizzle-orm"
import { db } from "@/src/db/db"
import {
  datasetVersions,
  datasets,
  fineTuningLogs,
  fineTuningTasks,
  modelRepo,
} from "@/src/db/schema"
import type {
  CreateFineTuningTaskPayload,
  FineTuningBaseModelSnapshot,
  FineTuningDatasetSnapshot,
  FineTuningLog,
  FineTuningTask,
  FineTuningTaskStatus,
  TrainingMethod,
  TrainingParameters,
  TrainingType,
  ValidationSetType,
} from "@/src/lib/types/finetuning"
import type { Model } from "@/src/lib/types"

const MOCK_QUEUE_MS = 2_000
const MOCK_RUN_MS = 8_000

type SessionUser = {
  id: string
  name?: string | null
  email?: string | null
}

function toIso(value?: Date | null) {
  return value ? value.toISOString() : undefined
}

function toBaseModelSnapshot(row: typeof modelRepo.$inferSelect): FineTuningBaseModelSnapshot {
  return {
    id: row.id,
    name: row.name,
    fileName: row.fileName,
    fileSize: row.fileSize,
    status: row.status,
    baseModel: row.baseModel,
    source: row.source,
    uploadType: row.uploadType,
    uploadMode: row.uploadMode ?? undefined,
    files: row.files ?? undefined,
    fileKey: row.fileKey ?? undefined,
    fileUrl: row.fileUrl ?? undefined,
    giteaRepo: row.giteaRepo ?? undefined,
    createdAt: row.createdAt.toISOString(),
  }
}

export function toFineTuningTask(row: typeof fineTuningTasks.$inferSelect): FineTuningTask {
  return {
    id: row.id,
    name: row.name,
    status: row.status as FineTuningTaskStatus,
    trainingType: row.trainingType as TrainingType,
    modelSource: row.modelSource as FineTuningTask["modelSource"],
    baseModelId: row.baseModelId,
    baseModelSnapshot: row.baseModelSnapshot as FineTuningBaseModelSnapshot,
    trainingMethod: row.trainingMethod as TrainingMethod,
    parameters: row.parameters as TrainingParameters,
    trainingDatasets: row.trainingDatasets as FineTuningDatasetSnapshot[],
    validationSetType: row.validationSetType as ValidationSetType,
    validationSplitPercent: row.validationSplitPercent ?? undefined,
    validationDatasets: (row.validationDatasets as FineTuningDatasetSnapshot[] | null) ?? undefined,
    outputModelName: row.outputModelName,
    artifactModelId: row.artifactModelId ?? undefined,
    progress: row.progress,
    runnerType: row.runnerType as FineTuningTask["runnerType"],
    runnerJobId: row.runnerJobId ?? undefined,
    errorMessage: row.errorMessage ?? undefined,
    createdBy: row.createdBy,
    createdByName: row.createdByName ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    startedAt: toIso(row.startedAt),
    finishedAt: toIso(row.finishedAt),
  }
}

export function toFineTuningLog(row: typeof fineTuningLogs.$inferSelect): FineTuningLog {
  return {
    id: row.id,
    taskId: row.taskId,
    level: row.level as FineTuningLog["level"],
    message: row.message,
    payload: (row.payload as FineTuningLog["payload"]) ?? undefined,
    createdAt: row.createdAt.toISOString(),
  }
}

async function appendLog(
  taskId: string,
  message: string,
  level: FineTuningLog["level"] = "info",
  payload?: Record<string, unknown>,
) {
  await db.insert(fineTuningLogs).values({
    id: randomUUID(),
    taskId,
    level,
    message,
    payload: payload ?? null,
  })
}

function validatePayload(payload: CreateFineTuningTaskPayload) {
  const taskName = payload.taskName?.trim()
  const outputModelName = payload.outputModelName?.trim()

  if (!taskName) return "任务名称不能为空"
  if (taskName.length > 50) return "任务名称不能超过 50 个字符"
  if (payload.trainingType !== "sft") return "当前仅支持 SFT 微调训练"
  if (payload.modelSource !== "custom") return "当前仅支持自定义模型"
  if (!payload.selectedModelId) return "请选择基础模型"
  if (!["efficient", "full"].includes(payload.trainingMethod)) return "训练方法不合法"
  if (!Array.isArray(payload.trainingDatasets) || payload.trainingDatasets.length === 0) {
    return "请选择训练集"
  }
  if (!["auto", "manual"].includes(payload.validationSetType)) return "验证集配置不合法"
  if (payload.validationSetType === "auto") {
    const percent = payload.validationSplitPercent
    if (typeof percent !== "number" || percent < 1 || percent > 50) {
      return "自动切分比例需在 1-50 之间"
    }
  }
  if (
    payload.validationSetType === "manual" &&
    (!Array.isArray(payload.validationDatasets) || payload.validationDatasets.length === 0)
  ) {
    return "请选择验证集"
  }
  if (!outputModelName) return "模型名称不能为空"
  if (outputModelName.length > 50) return "模型名称不能超过 50 个字符"

  return null
}

async function buildDatasetSnapshots(
  selected: CreateFineTuningTaskPayload["trainingDatasets"],
): Promise<{ snapshots?: FineTuningDatasetSnapshot[]; error?: string }> {
  const allDatasets = await db.select().from(datasets)
  const allVersions = await db.select().from(datasetVersions)

  const snapshots: FineTuningDatasetSnapshot[] = []
  for (const item of selected) {
    const dataset = allDatasets.find((entry) => entry.id === item.datasetId)
    if (!dataset) {
      return { error: `数据集不存在: ${item.datasetName || item.datasetId}` }
    }

    const version = allVersions.find(
      (entry) => entry.datasetId === item.datasetId && entry.version === item.version,
    )
    if (!version) {
      return { error: `数据集版本不存在: ${dataset.name}(${item.version})` }
    }

    snapshots.push({
      datasetId: dataset.id,
      datasetName: dataset.name,
      version: version.version,
      description: version.description,
      files: version.files ?? undefined,
      uploadType: version.uploadType,
      publicLink: version.publicLink ?? undefined,
      commitHash: version.commitHash ?? undefined,
      giteaRepo: version.giteaRepo ?? undefined,
    })
  }

  return { snapshots }
}

export async function createFineTuningTask(payload: CreateFineTuningTaskPayload, user: SessionUser) {
  const validationError = validatePayload(payload)
  if (validationError) {
    return { error: validationError, status: 400 as const }
  }

  const [baseModel] = await db
    .select()
    .from(modelRepo)
    .where(eq(modelRepo.id, payload.selectedModelId))
    .limit(1)

  if (!baseModel) {
    return { error: "基础模型不存在", status: 400 as const }
  }

  const trainingSnapshots = await buildDatasetSnapshots(payload.trainingDatasets)
  if (trainingSnapshots.error || !trainingSnapshots.snapshots) {
    return { error: trainingSnapshots.error ?? "训练集配置不合法", status: 400 as const }
  }

  const validationSnapshots =
    payload.validationSetType === "manual"
      ? await buildDatasetSnapshots(payload.validationDatasets ?? [])
      : { snapshots: [] }

  if (validationSnapshots.error || !validationSnapshots.snapshots) {
    return { error: validationSnapshots.error ?? "验证集配置不合法", status: 400 as const }
  }

  const now = new Date()
  const taskId = randomUUID()
  const runnerJobId = `mock-${taskId}`

  const [created] = await db
    .insert(fineTuningTasks)
    .values({
      id: taskId,
      name: payload.taskName.trim(),
      status: "queued",
      trainingType: payload.trainingType,
      modelSource: payload.modelSource,
      baseModelId: baseModel.id,
      baseModelSnapshot: toBaseModelSnapshot(baseModel),
      trainingMethod: payload.trainingMethod,
      parameters: payload.parameters,
      trainingDatasets: trainingSnapshots.snapshots,
      validationSetType: payload.validationSetType,
      validationSplitPercent:
        payload.validationSetType === "auto" ? payload.validationSplitPercent ?? 10 : null,
      validationDatasets:
        payload.validationSetType === "manual" ? validationSnapshots.snapshots : null,
      outputModelName: payload.outputModelName.trim(),
      progress: 8,
      runnerType: "mock",
      runnerJobId,
      createdBy: user.id,
      createdByName: user.name || user.email || "未知用户",
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  await appendLog(created.id, "调优任务已创建，等待训练资源。", "info", {
    runnerJobId,
    runnerType: "mock",
  })

  return { task: toFineTuningTask(created) }
}

async function createArtifactModel(task: typeof fineTuningTasks.$inferSelect) {
  if (task.artifactModelId) return task.artifactModelId

  const artifactId = randomUUID()
  const baseModel = task.baseModelSnapshot as FineTuningBaseModelSnapshot
  const metadata: Model["metadata"] = {
    fineTuningTaskId: task.id,
    trainingMethod: task.trainingMethod,
    parameters: task.parameters,
    trainingDatasets: task.trainingDatasets,
    validationSetType: task.validationSetType,
    validationDatasets: task.validationDatasets,
  }

  await db.insert(modelRepo).values({
    id: artifactId,
    name: task.outputModelName,
    fileName: `${task.outputModelName}.mock-artifact`,
    fileSize: 0,
    fileUrl: null,
    fileKey: null,
    status: "调优完成",
    baseModel: baseModel.name,
    source: "fine-tuning",
    uploadType: "fine-tuning",
    uploadMode: null,
    files: null,
    giteaRepo: null,
    fineTuningTaskId: task.id,
    metadata,
    createdAt: new Date(),
  })

  await appendLog(task.id, "训练完成，模型产物已写入模型仓库。", "info", {
    artifactModelId: artifactId,
  })

  return artifactId
}

export async function syncMockTask(row: typeof fineTuningTasks.$inferSelect) {
  if (row.runnerType !== "mock" || ["succeeded", "failed", "canceled"].includes(row.status)) {
    return row
  }

  const elapsed = Date.now() - row.createdAt.getTime()
  const previousStatus = row.status
  const nextValues: Partial<typeof fineTuningTasks.$inferInsert> = {
    updatedAt: new Date(),
  }

  if (elapsed < MOCK_QUEUE_MS) {
    nextValues.status = "queued"
    nextValues.progress = Math.max(row.progress, 8)
  } else if (elapsed < MOCK_QUEUE_MS + MOCK_RUN_MS) {
    const runElapsed = elapsed - MOCK_QUEUE_MS
    nextValues.status = "running"
    nextValues.startedAt = row.startedAt ?? new Date(row.createdAt.getTime() + MOCK_QUEUE_MS)
    nextValues.progress = Math.min(95, 20 + Math.floor((runElapsed / MOCK_RUN_MS) * 70))
  } else {
    nextValues.status = "succeeded"
    nextValues.progress = 100
    nextValues.startedAt = row.startedAt ?? new Date(row.createdAt.getTime() + MOCK_QUEUE_MS)
    nextValues.finishedAt = row.finishedAt ?? new Date()
  }

  if (nextValues.status === row.status && nextValues.progress === row.progress) {
    return row
  }

  let artifactModelId = row.artifactModelId
  if (nextValues.status === "succeeded") {
    artifactModelId = await createArtifactModel(row)
    nextValues.artifactModelId = artifactModelId
  }

  const [updated] = await db
    .update(fineTuningTasks)
    .set(nextValues)
    .where(eq(fineTuningTasks.id, row.id))
    .returning()

  if (previousStatus !== updated.status) {
    const message =
      updated.status === "running"
        ? "训练任务已开始运行。"
        : updated.status === "succeeded"
          ? "训练任务已成功完成。"
          : `任务状态更新为 ${updated.status}。`
    await appendLog(updated.id, message, "info", { status: updated.status })
  }

  return updated
}

export async function listFineTuningTasks() {
  const rows = await db.select().from(fineTuningTasks).orderBy(desc(fineTuningTasks.createdAt))
  const synced = []
  for (const row of rows) {
    synced.push(await syncMockTask(row))
  }
  return synced.map(toFineTuningTask)
}

export async function getFineTuningTaskById(taskId: string) {
  const [row] = await db
    .select()
    .from(fineTuningTasks)
    .where(eq(fineTuningTasks.id, taskId))
    .limit(1)

  if (!row) return null
  return toFineTuningTask(await syncMockTask(row))
}

export async function listFineTuningLogs(taskId: string) {
  const rows = await db
    .select()
    .from(fineTuningLogs)
    .where(eq(fineTuningLogs.taskId, taskId))
    .orderBy(asc(fineTuningLogs.createdAt))
  return rows.map(toFineTuningLog)
}

export async function cancelFineTuningTask(taskId: string, userId: string) {
  const [row] = await db
    .select()
    .from(fineTuningTasks)
    .where(and(eq(fineTuningTasks.id, taskId), eq(fineTuningTasks.createdBy, userId)))
    .limit(1)

  if (!row) return { error: "任务不存在或无权限操作", status: 404 as const }
  if (["succeeded", "failed", "canceled"].includes(row.status)) {
    return { error: "当前状态无法取消", status: 400 as const }
  }

  const [updated] = await db
    .update(fineTuningTasks)
    .set({
      status: "canceled",
      progress: row.progress,
      finishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(fineTuningTasks.id, taskId))
    .returning()

  await appendLog(taskId, "用户取消了调优任务。", "warn")
  return { task: toFineTuningTask(updated) }
}

export async function retryFineTuningTask(taskId: string, userId: string) {
  const [row] = await db
    .select()
    .from(fineTuningTasks)
    .where(and(eq(fineTuningTasks.id, taskId), eq(fineTuningTasks.createdBy, userId)))
    .limit(1)

  if (!row) return { error: "任务不存在或无权限操作", status: 404 as const }
  if (!["failed", "canceled"].includes(row.status)) {
    return { error: "仅失败或已取消任务支持重试", status: 400 as const }
  }

  const [updated] = await db
    .update(fineTuningTasks)
    .set({
      status: "queued",
      progress: 8,
      runnerJobId: `mock-${taskId}-${Date.now()}`,
      errorMessage: null,
      startedAt: null,
      finishedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(fineTuningTasks.id, taskId))
    .returning()

  await appendLog(taskId, "用户重试了调优任务。", "info")
  return { task: toFineTuningTask(updated) }
}

export async function deleteFineTuningTask(taskId: string, userId: string) {
  const [row] = await db
    .select()
    .from(fineTuningTasks)
    .where(and(eq(fineTuningTasks.id, taskId), eq(fineTuningTasks.createdBy, userId)))
    .limit(1)

  if (!row) return { error: "任务不存在或无权限操作", status: 404 as const }
  if (row.status === "running" || row.status === "queued") {
    return { error: "运行中任务请先取消后再删除", status: 400 as const }
  }

  await db.delete(fineTuningTasks).where(eq(fineTuningTasks.id, taskId))
  return { success: true }
}
