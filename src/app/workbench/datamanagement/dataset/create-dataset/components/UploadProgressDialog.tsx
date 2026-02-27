import { ProgressBar } from "@/src/components/ui/progress-bar"
import { useCreateDatasetFormStore } from "@/src/lib/stores/dataset/create-dataset-form.store"
import type { UploadProgressDialogProps } from "@/src/lib/types/components"

export function UploadProgressDialog({ totalFiles }: UploadProgressDialogProps) {
  const showProgressDialog = useCreateDatasetFormStore((s) => s.showProgressDialog)
  const uploadProgress = useCreateDatasetFormStore((s) => s.uploadProgress)
  const uploadedCount = useCreateDatasetFormStore((s) => s.uploadedCount)
  const currentFile = useCreateDatasetFormStore((s) => s.currentFile)

  if (!showProgressDialog) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-96 max-w-[90vw]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">上传进度</h3>
            {uploadProgress === 100 && <div className="text-chart-2 text-sm">✓ 完成</div>}
          </div>

          <div className="space-y-2">
            <ProgressBar value={uploadProgress} aria-label="上传进度" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{uploadProgress}%</span>
              <span>
                {uploadedCount} / {totalFiles} 个文件
              </span>
            </div>
          </div>

          {currentFile && (
            <div className="text-sm text-muted-foreground truncate">正在上传: {currentFile}</div>
          )}

          {uploadProgress === 100 && (
            <div className="text-center text-sm text-muted-foreground">所有文件上传完成</div>
          )}
        </div>
      </div>
    </div>
  )
}
