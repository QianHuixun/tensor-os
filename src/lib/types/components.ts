import type { FavoriteItem } from "./favorites"
import type { DataUsage, DataFormat, TextGenerationType, VisualUnderstandingType, VectorizationType } from "./dataset"

/**
 * 组件 Props 类型定义
 */
export interface FavoriteButtonProps {
  item: FavoriteItem
  className?: string
}

export interface UploadCardProps {
  onUpload: (files: File[]) => void
  accept?: string
  multiple?: boolean
}

export interface UploadProgressDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  progress: number
  fileName?: string
}

export interface DataFormatCardProps {
  dataUsage: DataUsage
  dataFormat: DataFormat
  textGenerationType: TextGenerationType
  visualUnderstandingType: VisualUnderstandingType
  vectorizationType: VectorizationType
  onDataUsageChange: (usage: DataUsage) => void
  onDataFormatChange: (format: DataFormat) => void
  onTextGenerationTypeChange: (type: TextGenerationType) => void
  onVisualUnderstandingTypeChange: (type: VisualUnderstandingType) => void
  onVectorizationTypeChange: (type: VectorizationType) => void
}

export interface BasicInfoCardProps {
  name: string
  description: string
  onNameChange: (name: string) => void
  onDescriptionChange: (description: string) => void
}
