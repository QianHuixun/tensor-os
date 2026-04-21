/**
 * 训练方式类型
 */
export type TrainingType = "sft"

/**
 * 模型来源类型
 */
export type ModelSource = "preset" | "custom"

/**
 * 训练方法类型
 */
export type TrainingMethod = "efficient" | "full"

/**
 * 验证集配置类型
 */
export type ValidationSetType = "auto" | "manual"

/**
 * Checkpoint保存间隔类型
 */
export type CheckpointIntervalType = "epoch" | "step"

/**
 * 训练任务状态
 */
export type FineTuningTaskStatus =
  | "pending"
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "canceled"

/**
 * 训练执行后端
 */
export type FineTuningRunnerType = "mock" | "local" | "docker" | "k8s" | "external"

/**
 * 训练参数配置
 */
export interface TrainingParameters {
  batch_size: number
  learning_rate: string
  n_epochs: number
  eval_steps: number
  lora_alpha: number
  lora_dropout: number
  lora_rank: number
  lr_scheduler_type: string
  max_length: number
}

export interface SelectedDatasetVersionPayload {
  datasetId: string
  datasetName: string
  version: string
}

export interface FineTuningDatasetSnapshot extends SelectedDatasetVersionPayload {
  description?: string
  files?: unknown
  uploadType?: string
  publicLink?: string
  commitHash?: string
  giteaRepo?: unknown
}

export interface FineTuningBaseModelSnapshot {
  id: string
  name: string
  fileName: string
  fileSize: number
  status: string
  baseModel: string
  source: string
  uploadType: string
  uploadMode?: string
  files?: unknown
  fileKey?: string
  fileUrl?: string
  giteaRepo?: unknown
  createdAt: string
}

export interface CreateFineTuningTaskPayload {
  taskName: string
  trainingType: TrainingType
  modelSource: ModelSource
  selectedModelId: string
  trainingMethod: TrainingMethod
  parameters: TrainingParameters
  trainingDatasets: SelectedDatasetVersionPayload[]
  validationSetType: ValidationSetType
  validationSplitPercent?: number
  validationDatasets?: SelectedDatasetVersionPayload[]
  outputModelName: string
}

/**
 * 模型精调任务
 */
export interface FineTuningTask {
  id: string
  name: string
  status: FineTuningTaskStatus
  trainingType: TrainingType
  modelSource: ModelSource
  baseModelId: string
  baseModelSnapshot: FineTuningBaseModelSnapshot
  trainingMethod: TrainingMethod
  parameters: TrainingParameters
  trainingDatasets: FineTuningDatasetSnapshot[]
  validationSetType: ValidationSetType
  validationSplitPercent?: number
  validationDatasets?: FineTuningDatasetSnapshot[]
  outputModelName: string
  artifactModelId?: string
  progress: number
  runnerType: FineTuningRunnerType
  runnerJobId?: string
  errorMessage?: string
  createdBy: string
  createdByName?: string
  createdAt: string
  updatedAt: string
  startedAt?: string
  finishedAt?: string
}

export interface FineTuningLog {
  id: string
  taskId: string
  level: "info" | "warn" | "error"
  message: string
  payload?: Record<string, unknown>
  createdAt: string
}

/**
 * 创建训练任务表单数据
 */
export interface CreateTrainingTaskForm {
  taskName: string
  trainingType: TrainingType
  modelSource: ModelSource
  selectedModel?: string
  selectedModelId?: string
  trainingMethod: TrainingMethod
  parameters: TrainingParameters
  trainingDataset?: string
  validationSetType: ValidationSetType
  validationSplitPercent: number
  validationDataset?: string
  modelName: string
  exportLimit: number
  checkpointIntervalType: CheckpointIntervalType
  checkpointInterval: number
}
