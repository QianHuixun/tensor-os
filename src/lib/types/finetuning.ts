/**
 * 模型精调相关类型定义
 */
export interface FineTuningTask {
  id: string
  name: string
  status: "运行中" | "已完成" | "失败" | "待运行"
  description?: string
  modelProduct?: string
  baseModel?: string
  trainingMethod?: string
  tags?: string[]
  createTime?: string
  runtime?: string
  creator?: string
  model?: string
  dataset?: string
  createdAt?: string
  updatedAt?: string
}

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

/**
 * 创建训练任务表单数据
 */
export interface CreateTrainingTaskForm {
  taskName: string
  trainingType: TrainingType
  modelSource: ModelSource
  selectedModel?: string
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
