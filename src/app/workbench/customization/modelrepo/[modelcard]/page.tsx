"use client"

import { useParams } from "next/navigation"
import { useState } from "react"
import { apiClient } from "@/src/lib/request/api"
import SimpleCard from "@/src/components/simple-card"
import {
  File,
  FileText,
  Info,
  Download,
  Loader2,
  ChevronDown as ChevronDownIcon,
  GitBranch,
  GitCommit,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import ReactMarkdown from "react-markdown"
import rehypeHighlight from "rehype-highlight"
import rehypeRaw from "rehype-raw"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"
import { useModelCard } from "@/src/app/workbench/customization/modelrepo/[modelcard]/useModelCard"
import { markdownComponents } from "@/src/app/workbench/customization/modelrepo/[modelcard]/markdownComponents"
import { getFileIcon } from "@/src/app/workbench/customization/modelrepo/[modelcard]/fileIcons"
import {
  canPreview,
  formatCommitTime,
  isImageFile,
  isTextFile,
  truncateCommitMessage,
} from "@/src/app/workbench/customization/modelrepo/[modelcard]/utils"

function PreviewImage({ src, alt }: { src: string; alt: string }) {
  const [imageLoadFailed, setImageLoadFailed] = useState(false)

  if (imageLoadFailed) {
    return <div className="py-4 text-sm text-muted-foreground">无法显示图片</div>
  }

  return (
    <img
      src={src}
      alt={alt}
      className="max-w-full h-auto rounded"
      onError={() => setImageLoadFailed(true)}
      crossOrigin="anonymous"
    />
  )
}

export default function ModelCardPage() {
  const params = useParams()
  const modelId = params.modelcard as string

  const {
    activeTab,
    setActiveTab,
    model,
    fileList,
    selectedFile,
    isDetailDialogOpen,
    setIsDetailDialogOpen,
    fileContent,
    isLoadingContent,
    contentError,
    readmeContent,
    isLoadingReadme,
    branches,
    selectedBranch,
    isBranchDropdownOpen,
    setIsBranchDropdownOpen,
    commitCount,
    isLoadingCommits,
    commits,
    isCommitsDialogOpen,
    setIsCommitsDialogOpen,
    handleOpenDetail,
    handleBranchChange,
    handleOpenCommitsDialog,
  } = useModelCard(modelId)

  async function handleDownload(fileUrl: string, fileName: string) {
    const { data } = await apiClient.get<Blob>("/api/model-repo/download", {
      params: { url: fileUrl, name: fileName },
      responseType: "blob",
    })
    const url = URL.createObjectURL(data)
    const a = document.createElement("a")
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col">
      <div className="bg-card-background">
        <SimpleCard
          modelName={model?.name || "模型名称"}
          createTime={model ? new Date(model.createdAt).toLocaleString() : "2026-01-27 10:00:00"}
        />
      </div>

      <div className="w-full h-20 rounded-md flex items-center gap-10">
        <button
          onClick={() => setActiveTab("introduction")}
          className={`text-lg font-medium w-25 h-10 text-center px-2 transition-colors ${
            activeTab === "introduction" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          模型介绍
        </button>
        <button
          onClick={() => setActiveTab("files")}
          className={`text-lg font-medium w-25 h-10 text-center px-2 transition-colors ${
            activeTab === "files" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          模型文件
        </button>
      </div>

      {model && model.uploadType === "link" && model.giteaRepo && (
        <div className="w-full px-2 py-3 bg-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => setIsBranchDropdownOpen(!isBranchDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 border rounded-md bg-white hover:bg-muted/30 text-sm font-medium"
              >
                <GitBranch className="h-4 w-4 text-muted-foreground" />
                <span>{selectedBranch}</span>
                <ChevronDownIcon className="h-4 w-4 text-muted-foreground" />
              </button>

              {isBranchDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsBranchDropdownOpen(false)} />
                  <div className="absolute top-full left-0 mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[200px] max-h-60 overflow-y-auto">
                    {branches.map((branch) => (
                      <button
                        key={branch.name}
                        onClick={() => handleBranchChange(branch.name)}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-muted/30 ${
                          selectedBranch === branch.name ? "bg-primary/10 text-primary" : ""
                        }`}
                      >
                        {branch.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            onClick={handleOpenCommitsDialog}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/30 rounded-md"
          >
            <GitCommit className="h-4 w-4" />
            <span>{commitCount}条提交</span>
          </button>
        </div>
      )}

      <div className="w-full rounded-md mt-4">
        {activeTab === "introduction" && (
          <div className="space-y-6">
            {isLoadingReadme ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/80" />
                <span className="ml-2 text-sm text-muted-foreground">加载中...</span>
              </div>
            ) : readmeContent ? (
              <div className="border rounded-lg bg-white p-6">
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown rehypePlugins={[rehypeRaw, rehypeHighlight]} components={markdownComponents}>
                    {readmeContent}
                  </ReactMarkdown>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 text-muted-foreground/60" />
                <p>未找到 README.md 文件</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "files" && (
          <div className="space-y-4">
            <div className="border rounded-lg bg-white overflow-hidden">
              {fileList.length > 0 ? (
                <div className="divide-y">
                  {fileList.map((file, index) => (
                    <div
                      key={file.fileKey || index}
                      className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {getFileIcon(file.fileName)}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-foreground truncate">{file.fileName}</div>
                          <div className="text-xs text-muted-foreground mt-1">{formatFileSize(file.fileSize)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-4">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenDetail(file)}>
                          <Info className="h-4 w-4 mr-1" />
                          详情
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDownload(file.fileUrl, file.fileName)}>
                            <Download className="h-4 w-4 mr-1" />
                            下载
                          </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <File className="h-12 w-12 mx-auto mb-3 text-muted-foreground/60" />
                  <p>暂无文件</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedFile?.fileName || "文件预览"}</DialogTitle>
            <DialogDescription>{selectedFile && formatFileSize(selectedFile.fileSize)}</DialogDescription>
          </DialogHeader>

          {selectedFile && (
            <div className="space-y-4">
              {canPreview(selectedFile.fileSize) ? (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">文件预览</label>
                  <div className="border rounded-lg p-4 bg-muted/30">
                    {isImageFile(selectedFile.fileName) ? (
                      <div className="max-h-96 overflow-auto flex justify-center">
                        <PreviewImage
                          key={selectedFile.fileUrl}
                          src={selectedFile.fileUrl}
                          alt={selectedFile.fileName}
                        />
                      </div>
                    ) : (
                      <div className="max-h-96 overflow-auto">
                        {isLoadingContent ? (
                          <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/80" />
                            <span className="ml-2 text-sm text-muted-foreground">加载中...</span>
                          </div>
                        ) : contentError ? (
                          <div className="text-sm text-destructive py-4">无法加载文件内容: {contentError}</div>
                        ) : fileContent !== null ? (
                          <pre className="text-xs font-mono whitespace-pre-wrap wrap-break-word bg-white p-4 rounded border">
                            {fileContent}
                          </pre>
                        ) : isTextFile(selectedFile.fileName) ? (
                          <div className="text-sm text-muted-foreground py-4">正在加载文件内容...</div>
                        ) : (
                          <div className="text-sm text-muted-foreground py-4">此文件类型不支持预览</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">文件预览</label>
                  <div className="border rounded-lg p-4 bg-muted/30">
                    <p className="text-sm text-muted-foreground">文件大小超过5MB，不支持在线预览</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isCommitsDialogOpen} onOpenChange={setIsCommitsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>提交记录</DialogTitle>
            <DialogDescription>
              {model?.giteaRepo?.repo} - {selectedBranch} 分支
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {isLoadingCommits ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/80" />
                <span className="ml-2 text-sm text-muted-foreground">加载中...</span>
              </div>
            ) : commits.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-muted/30 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">提交信息</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">提交ID</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">作者</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">时间</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">详情</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {commits.map((commit) => (
                      <tr key={commit.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 text-sm text-foreground">
                          <div className="max-w-md truncate" title={commit.message}>
                            {truncateCommitMessage(commit.message)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground font-mono">{commit.id.substring(0, 8)}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {commit.author.name || commit.author.username}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{formatCommitTime(commit.timestamp)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => {
                              if (model?.giteaRepo) {
                                window.open(`${model.giteaRepo.htmlUrl}/commit/${commit.id}`, "_blank")
                              }
                            }}
                            className="text-sm text-primary hover:text-primary hover:underline"
                          >
                            详情
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <GitCommit className="h-12 w-12 mx-auto mb-3 text-muted-foreground/60" />
                <p>暂无提交记录</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
