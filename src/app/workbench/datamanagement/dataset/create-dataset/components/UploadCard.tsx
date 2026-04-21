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
import { useCreateDatasetFormStore } from "@/src/lib/stores/dataset/create-dataset-form.store"
import type { UploadCardProps } from "@/src/lib/types/components"

export function UploadCard({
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
  const version = useCreateDatasetFormStore((s) => s.version)
  const setVersion = useCreateDatasetFormStore((s) => s.setVersion)
  const uploadType = useCreateDatasetFormStore((s) => s.uploadType)
  const setUploadType = useCreateDatasetFormStore((s) => s.setUploadType)
  const publicLink = useCreateDatasetFormStore((s) => s.publicLink)
  const setPublicLink = useCreateDatasetFormStore((s) => s.setPublicLink)

  const webkitDirectoryProps: React.InputHTMLAttributes<HTMLInputElement> & { webkitdirectory?: string } = {
    webkitdirectory: "",
  }
  return (
    <Card className="gap-0 py-0">
      <CardContent className="p-4">
        <FieldGroup>
          <Field>
            <div className="flex items-center gap-2">
              <FieldLabel>版本号</FieldLabel>
              <Info className="h-4 w-4 text-muted-foreground/80" />
            </div>
            <Input value={version} onChange={(e) => setVersion(e.target.value)} className="w-32" />
          </Field>

          <Field>
            <FieldLabel>
              文件上传
              <span className="text-destructive ml-1">*</span>
            </FieldLabel>
            <div className="space-y-3">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={uploadType === "local" ? "default" : "outline"}
                  onClick={() => setUploadType("local")}
                  className="h-9 flex-1"
                >
                  <Upload className="mr-1.5 size-3.5" />
                  本地上传
                </Button>
                <Button
                  type="button"
                  variant={uploadType === "link" ? "default" : "outline"}
                  onClick={() => setUploadType("link")}
                  className="h-9 flex-1"
                >
                  <Link2 className="mr-1.5 size-3.5" />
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
                    className={`console-dropzone ${isDragging ? "console-dropzone-active" : ""}`}
                  >
                    <Folder
                      className={`mx-auto mb-3 size-12 ${
                        isDragging ? "text-[#155db8]" : "text-[#8b95a6]"
                      }`}
                    />
                    <p className="mb-2 text-[13px] text-[#4f5b6f]">点击或拖拽文件夹到此区域上传</p>
                    <p className="text-xs text-[#8b95a6]">将保留文件夹结构</p>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div className="space-y-2 py-3">
                      <p className="text-[13px] font-medium text-[#697386]">已选择文件夹 ({folders.length})</p>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {folders.map((folder, index) => (
                          <div
                            key={`${folder.path}-${index}`}
                            className="flex items-center justify-between rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-3"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <Folder className="size-5 shrink-0 text-[#155db8]" />
                              <div className="flex-1 min-w-0">
                                <p className="truncate text-[13px] text-[#171c26]">{folder.path}</p>
                                <p className="text-xs text-[#697386]">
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
                    onChange={(e) => setPublicLink(e.target.value)}
                  />
                  <FieldDescription className="text-xs text-[#697386]">请输入可公开访问的数据集文件链接</FieldDescription>
                </div>
              )}
            </div>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
