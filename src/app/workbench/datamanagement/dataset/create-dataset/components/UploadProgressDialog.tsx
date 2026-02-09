type UploadProgressDialogProps = {
  open: boolean
  uploadProgress: number
  uploadedCount: number
  totalFiles: number
  currentFile: string
}

export function UploadProgressDialog({
  open,
  uploadProgress,
  uploadedCount,
  totalFiles,
  currentFile,
}: UploadProgressDialogProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-96 max-w-[90vw]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">上传进度</h3>
            {uploadProgress === 100 && <div className="text-green-500 text-sm">✓ 完成</div>}
          </div>

          <div className="space-y-2">
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>{uploadProgress}%</span>
              <span>
                {uploadedCount} / {totalFiles} 个文件
              </span>
            </div>
          </div>

          {currentFile && (
            <div className="text-sm text-gray-500 truncate">正在上传: {currentFile}</div>
          )}

          {uploadProgress === 100 && (
            <div className="text-center text-sm text-gray-600">所有文件上传完成</div>
          )}
        </div>
      </div>
    </div>
  )
}
