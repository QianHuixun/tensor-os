"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, Trash2, Upload } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"

type AvatarSettingsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  avatarUrl: string | null
  fallbackText: string
  error: string | null
  isUploading: boolean
  onUpload: (file: File) => Promise<void>
  onReset: () => Promise<void>
  onClearError: () => void
}

function createPreviewUrl(file: File): string {
  return URL.createObjectURL(file)
}

export function AvatarSettingsDialog({
  open,
  onOpenChange,
  avatarUrl,
  fallbackText,
  error,
  isUploading,
  onUpload,
  onReset,
  onClearError,
}: AvatarSettingsDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  useEffect(() => {
    if (open) {
      return
    }

    setSelectedFile(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    onClearError()
  }, [open, onClearError, previewUrl])

  const shownAvatarUrl = useMemo(() => previewUrl || avatarUrl, [previewUrl, avatarUrl])

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    setSelectedFile(file)

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }

    setPreviewUrl(file ? createPreviewUrl(file) : null)
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      return
    }

    await onUpload(selectedFile)
    onOpenChange(false)
  }

  const handleReset = async () => {
    await onReset()

    setSelectedFile(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>设置头像</DialogTitle>
          <DialogDescription>上传后头像将保存至对象存储，并同步到用户资料。</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="flex justify-center">
            <Avatar className="h-20 w-20 border border-border">
              <AvatarImage src={shownAvatarUrl ?? undefined} alt="用户头像预览" />
              <AvatarFallback>{fallbackText}</AvatarFallback>
            </Avatar>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="avatar-file-input">头像文件</Label>
            <Input
              id="avatar-file-input"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={isUploading}
            />
            <p className="text-xs text-muted-foreground">支持常见图片格式，建议小于 5MB。</p>
          </div>

          {error ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={isUploading || !avatarUrl}
            className="w-full sm:w-auto"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            恢复默认头像
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={isUploading || !selectedFile}
            className="w-full sm:w-auto"
          >
            {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            上传头像
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
