import type {
  DataUsage,
  DataFormat,
  TextGenerationType,
  VisualUnderstandingType,
  VectorizationType,
  FolderInfo,
  FileWithRelativePath,
} from "@/src/lib/types/dataset"

export type {
  DataUsage,
  DataFormat,
  TextGenerationType,
  VisualUnderstandingType,
  VectorizationType,
  FolderInfo,
  FileWithRelativePath,
}

const getRelativePath = (file: File): string => {
  const fileWithPath = file as FileWithRelativePath
  return fileWithPath.webkitRelativePath || file.name
}

export function getFolders(selectedFiles: File[]): FolderInfo[] {
  const folderMap = new Map<string, FolderInfo>()

  selectedFiles.forEach((file) => {
    const relativePath = getRelativePath(file)
    const folderPath = relativePath.includes("/")
      ? relativePath.substring(0, relativePath.lastIndexOf("/"))
      : "/"

    if (!folderMap.has(folderPath)) {
      folderMap.set(folderPath, {
        path: folderPath,
        fileCount: 0,
        totalSize: 0,
      })
    }

    const folder = folderMap.get(folderPath)!
    folder.fileCount++
    folder.totalSize += file.size
  })

  return Array.from(folderMap.values()).sort((a, b) => a.path.localeCompare(b.path))
}

export function generateDatasetId(): string {
  const timestamp = new Date().toISOString().replace(/[-:T]/g, "").split(".")[0]
  const randomStr = Math.random().toString(36).substring(2, 7)
  return `ds-${timestamp}-${randomStr}`
}

export function getDataFormatDisplay(params: {
  dataUsage: DataUsage
  dataFormat: DataFormat
  textGenerationType: TextGenerationType
  visualUnderstandingType: VisualUnderstandingType
  vectorizationType: VectorizationType
}): string {
  const usageText = params.dataUsage === "fineTuning" ? "模型精调" : "批量推理"

  let formatText = ""
  if (params.dataFormat === "textGeneration") {
    formatText = "文本生成"
  } else if (params.dataFormat === "visualUnderstanding") {
    formatText = "视觉理解"
  } else if (params.dataFormat === "vectorization") {
    formatText = "向量化"
  }

  let typeText = ""
  if (params.dataFormat === "textGeneration") {
    if (params.textGenerationType === "sft") {
      typeText = "SFT精调"
    } else if (params.textGenerationType === "dpo") {
      typeText = "直接偏好学习"
    } else if (params.textGenerationType === "pretrain") {
      typeText = "继续预训练"
    }
  } else if (params.dataFormat === "visualUnderstanding") {
    if (params.visualUnderstandingType === "sft") {
      typeText = "SFT精调"
    } else if (params.visualUnderstandingType === "dpo") {
      typeText = "视觉理解-DPO"
    }
  } else if (params.dataFormat === "vectorization") {
    typeText = "SFT精调"
  }

  return `${usageText} · ${formatText} > ${typeText}`
}
