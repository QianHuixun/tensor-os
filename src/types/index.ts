export interface Model {
    id: string
    name: string
    fileName: string
    fileSize: number
    fileUrl?: string
    fileKey?: string
    status: string
    baseModel: string
    source: string
    uploadType: string
    uploadMode?: "file" | "folder"
    files?: Array<{
      fileName: string
      filePath: string
      fileSize: number
      fileUrl: string
      fileKey: string
    }>
    createdAt: string
  }

export interface FileNode {
    name: string
    path: string
    type: "file" | "folder"
    size?: number
    children?: FileNode[]
}

export interface FileItem {
    fileName: string
    filePath: string
    fileSize: number
    fileUrl: string
    fileKey: string
}

export interface Dataset {
  id: string
  name: string
  dataFormat: string
  latestVersion: string
  status: "导入完成" | "导入中" | "失败"
  dataVolume: number
  updateTime: string
  createTime: string
  creator: string
}

export interface EvaluationTask {
  id: string
  name: string
  description: string
  status: "运行中" | "已完成" | "失败" | "待运行"
  modelService: string
  inferenceMethod: string
  progress: number
  createTime: string
}
