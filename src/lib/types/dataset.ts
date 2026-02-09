/**
 * 数据集相关类型定义
 */
export type DataUsage = "fineTuning" | "batchInference"

export type DataFormat = "textGeneration" | "visualUnderstanding" | "vectorization"

export type TextGenerationType = "sft" | "dpo" | "pretrain"

export type VisualUnderstandingType = "sft" | "dpo"

export type VectorizationType = "sft"

export interface FolderInfo {
  path: string
  fileCount: number
  totalSize: number
}

export type FileWithRelativePath = File & { webkitRelativePath?: string }
