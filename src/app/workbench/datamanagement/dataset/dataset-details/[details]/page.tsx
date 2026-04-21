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
      <div className="console-page flex items-center justify-center">
        <div className="text-center">
          <p className="text-[13px] text-[#697386]">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="console-page">
      <div className="console-shell-wide space-y-5">
        <div className="console-header">
          <div className="space-y-3">
            <div className="console-title-row">
              <Button variant="ghost" size="icon-sm" onClick={() => router.back()} aria-label="返回">
                <ArrowLeft className="size-4" />
              </Button>
              <div className="console-icon">
                <Folder className="size-4" />
              </div>
              <h1 className="console-title">{dataset.name}</h1>
            </div>
            <div className="grid gap-3 text-[13px] text-[#697386] md:grid-cols-4">
              <div><span className="font-medium text-[#4f5b6f]">数据格式:</span> {dataset.dataFormat}</div>
              <div><span className="font-medium text-[#4f5b6f]">创建者:</span> {dataset.creator}</div>
              <div><span className="font-medium text-[#4f5b6f]">创建时间:</span> {dataset.createTime}</div>
              <div><span className="font-medium text-[#4f5b6f]">更新时间:</span> {dataset.updateTime}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleCreateNewVersion} className="h-8 px-3">
              新建版本
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row">
          <div className="console-panel w-full p-4 lg:w-80">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-semibold text-[#171c26]">共{versions.length}版本</h2>
              <Button variant="ghost" size="icon" className="size-8" onClick={handleCreateNewVersion}>
                <Plus className="size-4" />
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
                  className={`cursor-pointer rounded-[6px] border p-3 transition-colors ${
                    selectedVersion?.version === version.version
                      ? "border-[#8bb8f4] bg-[#eef4ff]"
                      : "border-transparent hover:bg-[#f8fbff]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-[#171c26]">{version.version}</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="size-3" />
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
                  <div className="text-xs text-[#697386]">
                    数据量 {version.files?.length || 0} · 版本描述 {version.description || "无"}...
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="console-panel flex-1 overflow-hidden">
            {selectedVersion ? (
              <>
                <div className="border-b border-[#e6eaf0]">
                  <div className="console-tabs">
                    <button
                      onClick={() => setActiveTab("preview")}
                      className={`console-tab ${
                        activeTab === "preview"
                          ? "console-tab-active"
                          : ""
                      }`}
                    >
                      数据预览
                    </button>
                    <button
                      onClick={() => setActiveTab("details")}
                      className={`console-tab ${
                        activeTab === "details"
                          ? "console-tab-active"
                          : ""
                      }`}
                    >
                      版本详情
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {activeTab === "preview" ? (
                    <div className="flex h-[calc(100vh-400px)] flex-col gap-5 lg:flex-row">
                      <div className="w-full overflow-hidden rounded-[6px] border border-[#e6eaf0] lg:w-80">
                        <div className="border-b border-[#e6eaf0] bg-[#f8fafc] p-3 text-[13px] font-medium text-[#4f5b6f]">
                          文件列表 ({selectedVersion.files?.length || 0})
                        </div>
                        <div className="overflow-y-auto h-[calc(100vh-450px)]">
                          {selectedVersion.files && selectedVersion.files.length > 0 ? (
                            selectedVersion.files.map((file, index) => (
                              <div
                                key={index}
                                onClick={() => handleFileSelect(file)}
                                className={`cursor-pointer border-b border-[#edf1f6] p-3 transition-colors hover:bg-[#f8fbff] ${
                                  selectedFile?.fileKey === file.fileKey
                                    ? "border-l-2 border-l-[#155db8] bg-[#eef4ff]"
                                    : ""
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <FileText className="size-4 text-[#697386]" />
                                  <span className="truncate text-[13px] font-medium text-[#171c26]">
                                    {file.fileName}
                                  </span>
                                </div>
                                <div className="text-xs text-[#697386]">
                                  {formatFileSize(file.fileSize)}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="p-6 text-center text-[13px] text-[#697386]">暂无文件</div>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 overflow-hidden rounded-[6px] border border-[#e6eaf0]">
                        {selectedFile ? (
                          <div className="h-full flex flex-col">
                            <div className="border-b border-[#e6eaf0] bg-[#f8fafc] p-3">
                              <div className="text-[13px] font-medium text-[#171c26]">{selectedFile.fileName}</div>
                              <div className="mt-1 text-xs text-[#697386]">
                                存储于您的TOS路径: {selectedFile.fileKey}
                              </div>
                            </div>
                            <div className="flex-1 overflow-auto p-4">
                              {isLoadingContent ? (
                                <div className="flex items-center justify-center h-full">
                                  <p className="text-[13px] text-[#697386]">加载中...</p>
                                </div>
                              ) : contentError ? (
                                <div className="flex items-center justify-center h-full">
                                  <div className="text-center">
                                    <Info className="h-12 w-12 text-chart-4 mx-auto mb-3" />
                                    <p className="text-[13px] text-[#697386]">{contentError}</p>
                                  </div>
                                </div>
                              ) : (
                                <pre className="wrap-break-word overflow-x-auto whitespace-pre-wrap text-[13px]">
                                  {fileContent || "请选择文件预览"}
                                </pre>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="h-full flex items-center justify-center">
                            <div className="text-center">
                              <Folder className="mx-auto mb-4 size-16 text-[#8b95a6]" />
                              <p className="text-[13px] text-[#697386]">请选择一个文件预览</p>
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
                          <div className="mb-1 text-[13px] text-[#697386]">数据量</div>
                          <div className="text-[18px] font-semibold text-[#171c26]">{selectedVersion.files?.length || 0}</div>
                        </div>
                        <div />
                        <div>
                          <div className="mb-1 text-[13px] text-[#697386]">创建时间</div>
                          <div className="text-[18px] font-semibold text-[#171c26]">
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
                          <div className="mb-1 text-[13px] text-[#697386]">更新时间</div>
                          <div className="text-[18px] font-semibold text-[#171c26]">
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
              <div className="flex h-[calc(100vh-300px)] items-center justify-center">
                <div className="text-center">
                  <Folder className="mx-auto mb-4 size-16 text-[#8b95a6]" />
                  <p className="text-[13px] text-[#697386]">请选择一个版本查看详情</p>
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
