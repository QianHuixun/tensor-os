import type { FavoriteItem } from "./favorites"
import type { ChangeEvent, DragEvent, RefObject } from "react"
import type { FolderInfo } from "./dataset"

/**
 * 组件 Props 类型定义
 */
export interface FavoriteButtonProps {
  item: FavoriteItem
  className?: string
}

export interface UploadCardProps {
  isDragging: boolean
  fileInputRef: RefObject<HTMLInputElement | null>
  selectedFiles: File[]
  folders: FolderInfo[]
  onClickUploadArea: () => void
  onDragEnter: (event: DragEvent) => void
  onDragOver: (event: DragEvent) => void
  onDragLeave: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
  onFolderInputChange: (event: ChangeEvent<HTMLInputElement>) => void
}

export interface UploadProgressDialogProps {
  totalFiles: number
}
