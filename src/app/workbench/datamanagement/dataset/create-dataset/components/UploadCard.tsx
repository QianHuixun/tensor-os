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
    <Card>
      <CardContent className="pt-6">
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
                  className={`flex-1 ${
                    uploadType === "local" ? "bg-foreground hover:bg-foreground/90 text-white" : ""
                  }`}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  本地上传
                </Button>
                <Button
                  type="button"
                  variant={uploadType === "link" ? "default" : "outline"}
                  onClick={() => setUploadType("link")}
                  className={`flex-1 ${
                    uploadType === "link" ? "bg-foreground hover:bg-foreground/90 text-white" : ""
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
                      ${isDragging ? "border-primary bg-primary/10" : "border-border hover:border-border hover:bg-muted/30"}
                    `}
                  >
                    <Folder
                      className={`h-12 w-12 mx-auto mb-3 ${
                        isDragging ? "text-primary" : "text-muted-foreground/80"
                      }`}
                    />
                    <p className="text-sm text-muted-foreground mb-2">点击或拖拽文件夹到此区域上传</p>
                    <p className="text-xs text-muted-foreground/80">将保留文件夹结构</p>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div className="space-y-2 py-3">
                      <p className="text-sm text-muted-foreground font-medium">已选择文件夹 ({folders.length})</p>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {folders.map((folder, index) => (
                          <div
                            key={`${folder.path}-${index}`}
                            className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <Folder className="h-5 w-5 text-primary shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-foreground truncate">{folder.path}</p>
                                <p className="text-xs text-muted-foreground">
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
