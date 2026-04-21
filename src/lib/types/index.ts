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
    giteaRepo?: {
      owner: string
      repo: string
      htmlUrl: string
      cloneUrl: string
  }
  fineTuningTaskId?: string
  metadata?: Record<string, unknown>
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
  dataVolume: number
  updateTime: string
  createTime: string
  creator: string
  description: string
  files?: Array<{
    fileName: string
    filePath: string
    fileSize: number
    fileUrl: string
    fileKey: string
  }>
  uploadType?: "local" | "link"
  publicLink?: string // 原始公共链接（用于新建版本时验证）
  giteaRepo?: {
    owner: string
    repo: string
    htmlUrl: string
    cloneUrl: string
  }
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

export interface DatasetVersion {
  datasetId: string
  version: string
  description: string
  files?: FileItem[]
  uploadType: "local" | "link"
  publicLink?: string // 原始公共链接（用于新建版本时验证）
  commitHash?: string // Git commit hash，用于获取特定版本的文件快照
  createTime: string
  updateTime?: string
  giteaRepo?: {
    owner: string
    repo: string
    htmlUrl: string
    cloneUrl: string
  }
}
