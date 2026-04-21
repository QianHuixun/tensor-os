"use client"

import { useRouter, useParams } from "next/navigation"
import {
  ArrowLeft,
  Plus,
  MoreVertical,
  FileText,
  Info,
  Folder,
  AlertTriangle,
} from "lucide-react"
import { Button } from "@/src/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogMedia,
} from "@/src/components/ui/alert-dialog"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"
import { useDatasetDetails } from "@/src/app/workbench/datamanagement/dataset/dataset-details/useDatasetDetails"

export default function DatasetDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const datasetId = params.details as string

  const {
    dataset,
    versions,
    selectedVersion,
    setSelectedVersion,
    activeTab,
    setActiveTab,
    selectedFile,
    setSelectedFile,
    fileContent,
    setFileContent,
    isLoadingContent,
    contentError,
    deleteDialogOpen,
    setDeleteDialogOpen,
    versionToDelete,
    isDeleting,
    handleFileSelect,
    handleCreateNewVersion,
    handleDeleteVersionClick,
    handleDeleteVersion,
  } = useDatasetDetails(datasetId)

  if (!dataset) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="max-w-8xl mx-auto p-6">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-9 w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-3">
                <Folder className="h-6 w-6 text-muted-foreground" />
                <h1 className="text-2xl font-bold">{dataset.name}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={handleCreateNewVersion} className="bg-primary hover:bg-primary/90">
                新建版本
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm text-muted-foreground">
            <div>
              <span className="font-medium">数据格式:</span> {dataset.dataFormat}
            </div>
            <div>
              <span className="font-medium">创建者:</span> {dataset.creator}
            </div>
            <div>
              <span className="font-medium">创建时间:</span> {dataset.createTime}
            </div>
            <div>
              <span className="font-medium">更新时间:</span> {dataset.updateTime}
            </div>
          </div>
        </div>

        <div className="flex gap-6">
          <div className="w-80 bg-white rounded-lg border p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">共{versions.length}版本</h2>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCreateNewVersion}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-2 max-h-[calc(100vh-300px)] overflow-y-auto">
              {versions.map((version) => (
                <div
                  key={version.version}
                  onClick={() => {
                    setSelectedVersion(version)
                    setActiveTab("preview")
                    setSelectedFile(null)
                    setFileContent("")
                  }}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedVersion?.version === version.version
                      ? "bg-primary/10 border border-primary/30"
                      : "hover:bg-muted/30 border border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-foreground">{version.version}</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-3 w-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteVersionClick(version)
                          }}
                          className="text-destructive focus:text-destructive focus:bg-destructive/10"
                        >
                          删除版本
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    数据量 {version.files?.length || 0} · 版本描述 {version.description || "无"}...
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-white rounded-lg border">
            {selectedVersion ? (
              <>
                <div className="border-b">
                  <div className="flex gap-4 px-6">
                    <button
                      onClick={() => setActiveTab("preview")}
                      className={`py-3 px-1 border-b-2 transition-colors ${
                        activeTab === "preview"
                          ? "border-primary text-primary font-medium"
                          : "border-transparent text-muted-foreground hover:text-foreground/80"
                      }`}
                    >
                      数据预览
                    </button>
                    <button
                      onClick={() => setActiveTab("details")}
                      className={`py-3 px-1 border-b-2 transition-colors ${
                        activeTab === "details"
                          ? "border-primary text-primary font-medium"
                          : "border-transparent text-muted-foreground hover:text-foreground/80"
                      }`}
                    >
                      版本详情
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {activeTab === "preview" ? (
                    <div className="flex gap-6 h-[calc(100vh-400px)]">
                      <div className="w-80 border rounded-lg overflow-hidden">
                        <div className="p-3 bg-muted/30 border-b font-medium text-sm">
                          文件列表 ({selectedVersion.files?.length || 0})
                        </div>
                        <div className="overflow-y-auto h-[calc(100vh-450px)]">
                          {selectedVersion.files && selectedVersion.files.length > 0 ? (
                            selectedVersion.files.map((file, index) => (
                              <div
                                key={index}
                                onClick={() => handleFileSelect(file)}
                                className={`p-3 border-b cursor-pointer hover:bg-muted/30 transition-colors ${
                                  selectedFile?.fileKey === file.fileKey
                                    ? "bg-primary/10 border-l-2 border-l-blue-600"
                                    : ""
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <FileText className="h-4 w-4 text-muted-foreground/80" />
                                  <span className="text-sm font-medium text-foreground truncate">
                                    {file.fileName}
                                  </span>
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {formatFileSize(file.fileSize)}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="p-6 text-center text-muted-foreground">暂无文件</div>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 border rounded-lg overflow-hidden">
                        {selectedFile ? (
                          <div className="h-full flex flex-col">
                            <div className="p-3 bg-muted/30 border-b">
                              <div className="text-sm font-medium">{selectedFile.fileName}</div>
                              <div className="text-xs text-muted-foreground mt-1">
                                存储于您的TOS路径: {selectedFile.fileKey}
                              </div>
                            </div>
                            <div className="flex-1 overflow-auto p-4">
                              {isLoadingContent ? (
                                <div className="flex items-center justify-center h-full">
                                  <p className="text-muted-foreground">加载中...</p>
                                </div>
                              ) : contentError ? (
                                <div className="flex items-center justify-center h-full">
                                  <div className="text-center">
                                    <Info className="h-12 w-12 text-chart-4 mx-auto mb-3" />
                                    <p className="text-muted-foreground">{contentError}</p>
                                  </div>
                                </div>
                              ) : (
                                <pre className="text-sm whitespace-pre-wrap wrap-break-word overflow-x-auto">
                                  {fileContent || "请选择文件预览"}
                                </pre>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="h-full flex items-center justify-center">
                            <div className="text-center">
                              <Folder className="h-16 w-16 text-primary/80 mx-auto mb-4" />
                              <p className="text-muted-foreground">请选择一个文件预览</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6 h-133">
                      <div>
                        <h3 className="text-lg font-semibold mb-2">{selectedVersion.version}</h3>
                        <p className="text-muted-foreground mb-4">{selectedVersion.description || "无描述"}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">数据量</div>
                          <div className="text-lg font-semibold">{selectedVersion.files?.length || 0}</div>
                        </div>
                        <div />
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">创建时间</div>
                          <div className="text-lg font-semibold">
                            {selectedVersion.createTime
                              ? new Date(selectedVersion.createTime)
                                  .toLocaleString("zh-CN", {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                  .replace(/\//g, "-")
                              : "未知"}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">更新时间</div>
                          <div className="text-lg font-semibold">
                            {selectedVersion.updateTime
                              ? new Date(selectedVersion.updateTime)
                                  .toLocaleString("zh-CN", {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                  .replace(/\//g, "-")
                              : selectedVersion.createTime
                              ? new Date(selectedVersion.createTime)
                                  .toLocaleString("zh-CN", {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                  .replace(/\//g, "-")
                              : "未知"}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="h-[calc(100vh-300px)] flex items-center justify-center">
                <div className="text-center">
                  <Folder className="h-16 w-16 text-muted-foreground/80 mx-auto mb-4" />
                  <p className="text-muted-foreground">请选择一个版本查看详情</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </AlertDialogMedia>
            <AlertDialogTitle>确认删除版本</AlertDialogTitle>
            <AlertDialogDescription>
              {versionToDelete && (() => {
                const versionNum = parseInt(versionToDelete.version.replace("V", "")) || 0
                const laterVersions = versions.filter((v) => {
                  const vNum = parseInt(v.version.replace("V", "")) || 0
                  return vNum > versionNum
                })

                if (laterVersions.length > 0) {
                  return `删除版本 ${versionToDelete.version} 后，以下版本也将被删除：${laterVersions
                    .map((v) => v.version)
                    .join(", ")}.\n\n此操作将执行 Git revert，Gitea 仓库将回退到版本 ${versionToDelete.version} 之前的状态。\n\n此操作不可恢复，请谨慎操作。`
                }
                return `确定要删除版本 ${versionToDelete.version} 吗？\n\n此操作不可恢复。`
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDeleteVersion} disabled={isDeleting}>
              {isDeleting ? "删除中..." : "确定删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
