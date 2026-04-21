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
      <div className="w-96 max-w-[90vw] rounded-[6px] border border-[#e6eaf0] bg-white p-6 shadow-xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#171c26]">上传进度</h3>
            {uploadProgress === 100 && <div className="text-sm text-[#2f9e44]">完成</div>}
          </div>

          <div className="space-y-2">
            <ProgressBar value={uploadProgress} aria-label="上传进度" />
            <div className="flex justify-between text-[13px] text-[#697386]">
              <span>{uploadProgress}%</span>
              <span>
                {uploadedCount} / {totalFiles} 个文件
              </span>
            </div>
          </div>

          {currentFile && (
            <div className="truncate text-[13px] text-[#697386]">正在上传: {currentFile}</div>
          )}

          {uploadProgress === 100 && (
            <div className="text-center text-[13px] text-[#697386]">所有文件上传完成</div>
          )}
        </div>
      </div>
    </div>
  )
}
