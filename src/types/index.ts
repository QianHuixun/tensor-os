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
