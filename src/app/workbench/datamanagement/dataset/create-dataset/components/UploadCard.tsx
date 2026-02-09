import { Folder, Info, Link2, Upload } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Card, CardContent } from "@/src/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field"
import { Input } from "@/src/components/ui/input"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"
import type { FolderInfo } from "@/src/app/workbench/datamanagement/dataset/create-dataset/utils"

type UploadCardProps = {
  version: string
  onVersionChange: (value: string) => void
  uploadType: "local" | "link" | null
  onUploadTypeChange: (value: "local" | "link") => void
  publicLink: string
  onPublicLinkChange: (value: string) => void
  isDragging: boolean
  fileInputRef: React.RefObject<HTMLInputElement | null>
  selectedFiles: File[]
  folders: FolderInfo[]
  onClickUploadArea: () => void
  onDragEnter: (event: React.DragEvent) => void
  onDragOver: (event: React.DragEvent) => void
  onDragLeave: (event: React.DragEvent) => void
  onDrop: (event: React.DragEvent) => void
  onFolderInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void
}

export function UploadCard({
  version,
  onVersionChange,
  uploadType,
  onUploadTypeChange,
  publicLink,
  onPublicLinkChange,
  isDragging,
  fileInputRef,
  selectedFiles,
  folders,
  onClickUploadArea,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onFolderInputChange,
}: UploadCardProps) {
  const webkitDirectoryProps: React.InputHTMLAttributes<HTMLInputElement> & { webkitdirectory?: string } = {
    webkitdirectory: "",
  }
  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup>
          <Field>
            <div className="flex items-center gap-2">
              <FieldLabel>版本号</FieldLabel>
              <Info className="h-4 w-4 text-gray-400" />
            </div>
            <Input value={version} onChange={(e) => onVersionChange(e.target.value)} className="w-32" />
          </Field>

          <Field>
            <FieldLabel>
              文件上传
              <span className="text-red-500 ml-1">*</span>
            </FieldLabel>
            <div className="space-y-3">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={uploadType === "local" ? "default" : "outline"}
                  onClick={() => onUploadTypeChange("local")}
                  className={`flex-1 ${
                    uploadType === "local" ? "bg-gray-900 hover:bg-gray-800 text-white" : ""
                  }`}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  本地上传
                </Button>
                <Button
                  type="button"
                  variant={uploadType === "link" ? "default" : "outline"}
                  onClick={() => onUploadTypeChange("link")}
                  className={`flex-1 ${
                    uploadType === "link" ? "bg-gray-900 hover:bg-gray-800 text-white" : ""
                  }`}
                >
                  <Link2 className="h-4 w-4 mr-2" />
                  公共链接匹配
                </Button>
              </div>

              {uploadType === "local" && (
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    {...webkitDirectoryProps}
                    multiple
                    className="hidden"
                    onChange={onFolderInputChange}
                  />

                  <div
                    onClick={onClickUploadArea}
                    onDragEnter={onDragEnter}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    className={`
                      border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
                      transition-colors min-h-[240px] flex flex-col items-center justify-center
                      ${isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"}
                    `}
                  >
                    <Folder
                      className={`h-12 w-12 mx-auto mb-3 ${
                        isDragging ? "text-blue-500" : "text-gray-400"
                      }`}
                    />
                    <p className="text-sm text-gray-600 mb-2">点击或拖拽文件夹到此区域上传</p>
                    <p className="text-xs text-gray-400">将保留文件夹结构</p>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div className="space-y-2 py-3">
                      <p className="text-sm text-gray-600 font-medium">已选择文件夹 ({folders.length})</p>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {folders.map((folder, index) => (
                          <div
                            key={`${folder.path}-${index}`}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <Folder className="h-5 w-5 text-blue-500 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-gray-900 truncate">{folder.path}</p>
                                <p className="text-xs text-gray-500">
                                  {folder.fileCount} 个文件 · {formatFileSize(folder.totalSize)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {uploadType === "link" && (
                <div className="space-y-2">
                  <Input
                    type="url"
                    placeholder="请输入公共链接地址"
                    value={publicLink}
                    onChange={(e) => onPublicLinkChange(e.target.value)}
                  />
                  <FieldDescription>请输入可公开访问的数据集文件链接</FieldDescription>
                </div>
              )}
            </div>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
