"use client"

import { useParams } from "next/navigation"
import SimpleCard from "@/src/components/simple-card"
import {
  File,
  FileText,
  Info,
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
            activeTab === "introduction" ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          模型介绍
        </button>
        <button
          onClick={() => setActiveTab("files")}
          className={`text-lg font-medium w-25 h-10 text-center px-2 transition-colors ${
            activeTab === "files" ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-600 hover:text-gray-900"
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
                className="flex items-center gap-2 px-3 py-1.5 border rounded-md bg-white hover:bg-gray-50 text-sm font-medium"
              >
                <GitBranch className="h-4 w-4 text-gray-500" />
                <span>{selectedBranch}</span>
                <ChevronDownIcon className="h-4 w-4 text-gray-500" />
              </button>

              {isBranchDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsBranchDropdownOpen(false)} />
                  <div className="absolute top-full left-0 mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[200px] max-h-60 overflow-y-auto">
                    {branches.map((branch) => (
                      <button
                        key={branch.name}
                        onClick={() => handleBranchChange(branch.name)}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                          selectedBranch === branch.name ? "bg-blue-50 text-blue-600" : ""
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
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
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
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                <span className="ml-2 text-sm text-gray-500">加载中...</span>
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
              <div className="text-center py-12 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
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
                      className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {getFileIcon(file.fileName)}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">{file.fileName}</div>
                          <div className="text-xs text-gray-500 mt-1">{formatFileSize(file.fileSize)}</div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleOpenDetail(file)} className="ml-4">
                        <Info className="h-4 w-4 mr-1" />
                        详情
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <File className="h-12 w-12 mx-auto mb-3 text-gray-300" />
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
                  <label className="text-sm font-medium text-gray-500">文件预览</label>
                  <div className="border rounded-lg p-4 bg-gray-50">
                    {isImageFile(selectedFile.fileName) ? (
                      <div className="max-h-96 overflow-auto flex justify-center">
                        <img
                          src={selectedFile.fileUrl}
                          alt={selectedFile.fileName}
                          className="max-w-full h-auto rounded"
                          onError={(e) => {
                            e.currentTarget.style.display = "none"
                            const errorDiv = e.currentTarget.nextElementSibling as HTMLElement
                            if (errorDiv) errorDiv.style.display = "block"
                          }}
                          crossOrigin="anonymous"
                        />
                        <div style={{ display: "none" }} className="text-sm text-gray-500 py-4">
                          无法显示图片
                        </div>
                      </div>
                    ) : (
                      <div className="max-h-96 overflow-auto">
                        {isLoadingContent ? (
                          <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                            <span className="ml-2 text-sm text-gray-500">加载中...</span>
                          </div>
                        ) : contentError ? (
                          <div className="text-sm text-red-500 py-4">无法加载文件内容: {contentError}</div>
                        ) : fileContent !== null ? (
                          <pre className="text-xs font-mono whitespace-pre-wrap wrap-break-word bg-white p-4 rounded border">
                            {fileContent}
                          </pre>
                        ) : isTextFile(selectedFile.fileName) ? (
                          <div className="text-sm text-gray-500 py-4">正在加载文件内容...</div>
                        ) : (
                          <div className="text-sm text-gray-500 py-4">此文件类型不支持预览</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-500">文件预览</label>
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <p className="text-sm text-gray-500">文件大小超过5MB，不支持在线预览</p>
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
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                <span className="ml-2 text-sm text-gray-500">加载中...</span>
              </div>
            ) : commits.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">提交信息</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">提交ID</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">作者</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">时间</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">详情</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {commits.map((commit) => (
                      <tr key={commit.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          <div className="max-w-md truncate" title={commit.message}>
                            {truncateCommitMessage(commit.message)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 font-mono">{commit.id.substring(0, 8)}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {commit.author.name || commit.author.username}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatCommitTime(commit.timestamp)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => {
                              if (model?.giteaRepo) {
                                window.open(`${model.giteaRepo.htmlUrl}/commit/${commit.id}`, "_blank")
                              }
                            }}
                            className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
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
              <div className="text-center py-12 text-gray-500">
                <GitCommit className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>暂无提交记录</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
