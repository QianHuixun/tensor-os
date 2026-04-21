"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Upload, Link2, Folder, Box } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field"
import { Card, CardContent } from "@/src/components/ui/card"
import { ProgressBar } from "@/src/components/ui/progress-bar"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { useDrag } from "@/src/app/hooks/useDrag"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"
import { getModels, replaceModels } from "@/src/services/metadata"
import { useModelStore } from "@/src/lib/stores/model/model.store"

function toSafeStorageSegment(value: string) {
  const normalized = value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")

  return normalized || "model"
}

export default function ModelUploadPage() {
  const router = useRouter()
  const addModel = useModelStore((s) => s.addModel)
  const [modelName, setModelName] = useState("")
  const [uploadType, setUploadType] = useState<"local" | "link" | null>(null)
  const [publicLink, setPublicLink] = useState("")
  const [isUploading, setIsUploading] = useState(false)
  const [showProgressDialog, setShowProgressDialog] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [currentFile, setCurrentFile] = useState("")
  const [uploadedCount, setUploadedCount] = useState(0)

  const {
    isDragging,
    fileInputRef,
    selectedFiles,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    handleClick,
    handleFolderInputChange,
  } =useDrag()

  // 从文件列表中提取文件夹信息（只显示根文件夹）
  const getFolders = () => {
    const folderMap = new Map<string, { path: string; fileCount: number; totalSize: number }>()
    
    selectedFiles.forEach((file) => {
      const fileWithPath = file as File & { webkitRelativePath?: string }
      const relativePath = fileWithPath.webkitRelativePath || file.name
      
      if (relativePath.includes('/')) {
        // 提取根文件夹（第一个路径段）
        const rootFolder = relativePath.split('/')[0]
        
        if (!folderMap.has(rootFolder)) {
          folderMap.set(rootFolder, {
            path: rootFolder,
            fileCount: 0,
            totalSize: 0
          })
        }
        
        const folder = folderMap.get(rootFolder)!
        folder.fileCount++
        folder.totalSize += file.size
      } else {
        // 如果没有路径，说明是根目录的文件，显示为根文件夹
        if (!folderMap.has('.')) {
          folderMap.set('.', {
            path: '根目录',
            fileCount: 0,
            totalSize: 0
          })
        }
        
        const folder = folderMap.get('.')!
        folder.fileCount++
        folder.totalSize += file.size
      }
    })
    
    return Array.from(folderMap.values()).sort((a, b) => a.path.localeCompare(b.path))
  }

  // 处理确认
  const handleConfirm = async () => {
    // 验证必填项
    if (!modelName.trim()) {
      alert("请输入模型名称")
      return
    }

    if (uploadType === "local" && selectedFiles.length === 0) {
      alert("请选择要上传的文件")
      return
    }

    if (uploadType === "link" && !publicLink.trim()) {
      alert("请输入公共链接地址")
      return
    }

    // 处理公共链接：如果没有 .git 后缀，自动添加
    let processedPublicLink = publicLink.trim()
    if (uploadType === "link" && processedPublicLink) {
      // 移除末尾的斜杠（如果有）
      processedPublicLink = processedPublicLink.replace(/\/$/, '')
      // 如果没有 .git 后缀，添加它
      if (!processedPublicLink.endsWith('.git')) {
        processedPublicLink = processedPublicLink + '.git'
        console.log(processedPublicLink)
      }
    }

    // 设置上传状态
    setIsUploading(true)

    try {
      const existingModels = await getModels()
      const storageFolderName = toSafeStorageSegment(modelName)

      // 为每个文件创建一个模型条目
      if (uploadType === "local" && selectedFiles.length > 0) {
        // 获取存储配置（从环境变量）
        const storageConfig = getStorageConfig()

        // 创建 S3Provider 实例
        const s3Provider = new S3Provider(storageConfig)

        // 文件夹上传：将所有文件作为一个模型条目
        if (selectedFiles.length > 0) {
          // 显示进度弹窗
          setShowProgressDialog(true)
          setUploadProgress(0)
          setUploadedCount(0)
          
          // 上传所有文件并保留文件夹结构
          const uploadedFiles = []
          const totalFiles = selectedFiles.length
          
          for (let i = 0; i < selectedFiles.length; i++) {
            const file = selectedFiles[i]
            // 更新当前上传的文件名
            setCurrentFile(file.name)
            
            // 获取文件类型
            const contentType = file.type || "application/octet-stream"
            
            // 获取文件的相对路径（保留文件夹结构）
            const fileWithPath = file as File & { webkitRelativePath?: string }
            const relativePath = fileWithPath.webkitRelativePath || file.name
            
            // 上传文件到 S3，保留完整的文件夹结构和文件名
            // 将完整的相对路径（包括文件夹和文件名）作为 filename 传递
            // folder 只包含模型的基础路径
            const result = await s3Provider.uploadFile({
              file: file,
              filename: relativePath, // 完整的相对路径，包括文件夹和文件名
              contentType: contentType,
              folder: `models/${storageFolderName}`, // 基础路径，完整的文件路径会在 filename 中
            })

            uploadedFiles.push({
              fileName: file.name,
              filePath: relativePath, // 保存相对路径
              fileSize: file.size,
              fileUrl: result.url,
              fileKey: result.key,
            })
            
            // 更新进度
            const progress = Math.round(((i + 1) / totalFiles) * 100)
            setUploadProgress(progress)
            setUploadedCount(i + 1)
          }
          
          // 计算总大小
          const totalSize = uploadedFiles.reduce((sum, f) => sum + f.fileSize, 0)
          
          // 创建一个模型条目，包含所有文件信息
          const newModel = {
            id: `model-${Date.now()}`,
            name: modelName,
            fileName: selectedFiles[0].name, // 主文件名
            fileSize: totalSize,
            fileUrl: uploadedFiles[0]?.fileUrl,
            fileKey: uploadedFiles[0]?.fileKey, // 主文件的 key，用于构建文件树
            files: uploadedFiles, // 保存所有文件信息
            status: "已上传",
            baseModel: "-",
            source: "本地上传",
            uploadType: "local",
            uploadMode: "folder" as const,
            createdAt: new Date().toISOString(),
          }

          await replaceModels([...existingModels, newModel])
          addModel(newModel)
        }
      } else if (uploadType === "link" && processedPublicLink) {
        // 公共链接匹配：创建 Gitea 仓库并上传文件
        setShowProgressDialog(true)
        setUploadProgress(0)
        setCurrentFile("正在创建 Gitea 仓库...")

        try {
          // 导入 Gitea 服务
          const { giteaService } = await import("@/src/services/gitea")

          // 检查是否是 Git 仓库链接
          const isGitRepo = processedPublicLink.endsWith('.git') || processedPublicLink.includes('/.git')
          
          if (isGitRepo) {
            // Git 仓库：使用迁移 API
            setUploadProgress(10)
            setCurrentFile("正在迁移 Git 仓库到 Gitea...")
            
            const result = await giteaService.createRepositoryWithFiles(
              modelName.toLowerCase().replace(/\s+/g, "-"), // 仓库名称：转换为小写并替换空格
              `模型仓库: ${modelName}`, // 描述
              [processedPublicLink], // Git 仓库链接
              {
                private: false,
                branch: "main",
              },
              (current, total) => {
                // 迁移进度（迁移操作是异步的，这里只是显示状态）
                setUploadProgress(30 + Math.round((current / total) * 70))
                setCurrentFile(`正在迁移仓库... ${current}/${total}`)
              }
            )
            
            setUploadProgress(100)
            setCurrentFile("迁移完成")
            
            // 保存模型信息
            const newModel = {
              id: `model-${Date.now()}`,
              name: modelName,
              fileName: result.repository.name,
              fileSize: result.repository.size || 0,
              fileUrl: result.repository.html_url, // Gitea 仓库 URL
              fileKey: result.repository.clone_url, // Git 克隆地址
              status: "已迁移",
              baseModel: "-",
              source: "公共链接",
              uploadType: "link",
              createdAt: new Date().toISOString(),
              // 保存 Gitea 仓库信息
              giteaRepo: {
                owner: result.repository.owner.username,
                repo: result.repository.name,
                htmlUrl: result.repository.html_url,
                cloneUrl: result.repository.clone_url,
              },
            }

            await replaceModels([...existingModels, newModel])
            addModel(newModel)

            // 延迟关闭进度弹窗并跳转
            setTimeout(() => {
              setShowProgressDialog(false)
              router.push("/workbench/customization/modelrepo")
            }, 500)
            
            return
          }

          // 文件链接：创建仓库并上传文件
          setUploadProgress(10)
          setCurrentFile("正在创建 Gitea 仓库...")

          const result = await giteaService.createRepositoryWithFiles(
            modelName.toLowerCase().replace(/\s+/g, "-"), // 仓库名称：转换为小写并替换空格
            `模型仓库: ${modelName}`, // 描述
            [processedPublicLink], // 公共链接数组
            {
              private: false,
              branch: "main",
            },
            (current, total) => {
              // 进度回调：10% (创建仓库) + 90% (上传文件)
              const progress = 10 + Math.round((current / total) * 90)
              setUploadProgress(progress)
              setCurrentFile(`正在上传文件 ${current}/${total}...`)
            }
          )

          setUploadProgress(100)
          setCurrentFile("上传完成")

          // 保存模型信息
        const newModel = {
          id: `model-${Date.now()}`,
          name: modelName,
            fileName: result.uploadedFiles[0]?.path || processedPublicLink,
            fileSize: result.uploadedFiles[0]?.size || 0,
            fileUrl: result.repository.html_url, // Gitea 仓库 URL
            fileKey: result.repository.clone_url, // Git 克隆地址
          status: "已上传",
          baseModel: "-",
          source: "公共链接",
          uploadType: "link",
          createdAt: new Date().toISOString(),
            // 保存 Gitea 仓库信息
            giteaRepo: {
              owner: result.repository.owner.username,
              repo: result.repository.name,
              htmlUrl: result.repository.html_url,
              cloneUrl: result.repository.clone_url,
            },
        }

        await replaceModels([...existingModels, newModel])
        addModel(newModel)

          console.log("Gitea 仓库创建成功:", result.repository)
          console.log("上传的文件:", result.uploadedFiles)
        } catch (error) {
          console.error("创建 Gitea 仓库失败:", error)
          setShowProgressDialog(false)
          
          // 提供更详细的错误信息
          let errorMessage = "创建 Gitea 仓库失败\n\n"
          
          if (error instanceof Error) {
            errorMessage += `错误: ${error.message}\n\n`
            
            // 如果是配置错误，提供更详细的说明
            if (error.message.includes("未配置") || error.message.includes("404")) {
              errorMessage += "配置检查：\n"
              errorMessage += "1. 请确保在 .env.local 文件中配置了以下环境变量：\n"
              errorMessage += "   NEXT_PUBLIC_GITEA_API_URL=https://your-gitea-server.com\n"
              errorMessage += "   NEXT_PUBLIC_GIT_TOKEN=your-access-token\n\n"
              errorMessage += "2. 配置后请重启开发服务器\n"
              errorMessage += "3. 确保 Gitea 服务器地址正确（不包含 /api/v1 路径）\n"
            } else {
              errorMessage += "请检查：\n"
              errorMessage += "1. Gitea 服务器地址配置是否正确\n"
              errorMessage += "2. Access Token 是否有效\n"
              errorMessage += "3. 公共链接是否可访问\n"
              errorMessage += "4. 网络连接是否正常\n"
            }
          } else {
            errorMessage += "未知错误，请查看控制台获取详细信息"
          }
          
          alert(errorMessage)
          setIsUploading(false)
          return
        }
      }

      // 延迟关闭进度弹窗并跳转
      setTimeout(() => {
        setShowProgressDialog(false)
        router.push("/workbench/customization/modelrepo")
      }, 500)
    } catch (error) {
      console.error("上传文件失败:", error)
      setShowProgressDialog(false)
      const message = error instanceof Error ? error.message : "未知错误"
      if (message.includes("加载模型仓库元数据失败") || message.includes("服务器开小差了")) {
        alert("读取模型仓库失败，请先检查数据库迁移是否已执行，以及 /api/model-repo 是否可正常访问。")
      } else {
        alert(`上传文件失败: ${message}`)
      }
    } finally {
      setIsUploading(false)
    }
  }

  // 处理取消
  const handleCancel = () => {
    router.back()
  }

  return (
    <div className="console-page">
      <div className="console-shell space-y-5">
        <div className="console-header">
          <div className="space-y-2">
            <div className="console-title-row">
              <Button variant="ghost" size="icon-sm" onClick={() => router.back()} aria-label="返回">
                <ArrowLeft className="size-4" />
              </Button>
              <div className="console-icon">
                <Box className="size-4" />
              </div>
              <h1 className="console-title">模型上传</h1>
            </div>
            <p className="console-description">
              上传本地模型文件夹，或通过公共链接迁移模型资产。
            </p>
          </div>
        </div>

        <Card className="gap-0 py-0">
          <CardContent className="p-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="model-name">
                  模型名称 <span className="text-destructive ml-1">*</span>
                </FieldLabel>
                <Input
                  id="model-name"
                  type="text"
                  placeholder="请输入"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel>
                  模型文件 <span className="text-destructive ml-1">*</span>
                </FieldLabel>
                <div className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <Button
                      type="button"
                      variant={uploadType === "local" ? "default" : "outline"}
                      onClick={() => setUploadType("local")}
                      className="h-9"
                    >
                      <Upload className="mr-1.5 size-3.5" />
                      本地上传
                    </Button>
                    <Button
                      type="button"
                      variant={uploadType === "link" ? "default" : "outline"}
                      onClick={() => setUploadType("link")}
                      className="h-9"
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
                        {...({ webkitdirectory: "" } as React.InputHTMLAttributes<HTMLInputElement> & {
                          webkitdirectory?: string
                        })}
                        multiple
                        className="hidden"
                        onChange={handleFolderInputChange}
                      />

                      <div
                        onClick={handleClick}
                        onDragEnter={handleDragEnter}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`console-dropzone ${isDragging ? "console-dropzone-active" : ""}`}
                      >
                        <Folder className={`mb-3 size-12 ${isDragging ? "text-[#155db8]" : "text-[#8b95a6]"}`} />
                        <p className="mb-2 text-[13px] text-[#4f5b6f]">点击或拖拽文件夹到此区域上传</p>
                        <p className="text-xs text-[#8b95a6]">将保留文件夹结构</p>
                      </div>

                      {selectedFiles.length > 0 && (
                        <div className="space-y-2 py-2">
                          <p className="text-[13px] font-medium text-[#697386]">
                            已选择文件夹 ({getFolders().length})
                          </p>
                          <div className="max-h-48 space-y-2 overflow-y-auto">
                            {getFolders().map((folder, index) => (
                              <div
                                key={`${folder.path}-${index}`}
                                className="flex items-center justify-between rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-3"
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <Folder className="size-5 shrink-0 text-[#155db8]" />
                                  <div className="min-w-0 flex-1">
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
                      <FieldDescription className="text-xs text-[#697386]">
                        请输入可公开访问的模型文件链接
                      </FieldDescription>
                    </div>
                  )}
                </div>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <div className="console-actionbar justify-end">
          <div className="flex justify-end gap-3 md:ml-auto">
            <Button type="button" variant="outline" onClick={handleCancel} className="h-8 px-4">
              取消
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isUploading}
              className="h-8 px-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? "上传中..." : "确认"}
            </Button>
          </div>
        </div>
      </div>

      {/* 上传进度弹窗 */}
      {showProgressDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-96 max-w-[90vw] rounded-[6px] border border-[#e6eaf0] bg-white p-6 shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[#171c26]">上传进度</h3>
                {uploadProgress === 100 && (
                  <div className="text-sm text-[#2f9e44]">完成</div>
                )}
              </div>
              
              {/* 进度条 */}
              <div className="space-y-2">
                <ProgressBar value={uploadProgress} aria-label="上传进度" />
                <div className="flex justify-between text-[13px] text-[#697386]">
                  <span>{uploadProgress}%</span>
                  <span>{uploadedCount} / {selectedFiles.length} 个文件</span>
                </div>
              </div>
              
              {/* 当前上传的文件 */}
              {currentFile && (
                <div className="truncate text-[13px] text-[#697386]">
                  正在上传: {currentFile}
                </div>
              )}
              
              {/* 上传完成提示 */}
              {uploadProgress === 100 && (
                <div className="text-center text-[13px] text-[#697386]">
                  所有文件上传完成
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
