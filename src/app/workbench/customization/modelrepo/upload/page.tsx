"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Upload, Link2, Info, Lock, X, File, Folder } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field"
import { Card, CardContent } from "@/src/components/ui/card"
import { S3Provider } from "@/src/app/storage/provider/s3"
import type { StorageConfig } from "@/src/app/storage/types"

export default function ModelUploadPage() {
  const router = useRouter()
  const [modelName, setModelName] = useState("")
  const [uploadType, setUploadType] = useState<"local" | "link" | null>(null)
  const [publicLink, setPublicLink] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [showProgressDialog, setShowProgressDialog] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [currentFile, setCurrentFile] = useState("")
  const [uploadedCount, setUploadedCount] = useState(0)
  const folderInputRef = useRef<HTMLInputElement>(null)

  // 处理文件选择
  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return
    
    const newFiles = Array.from(selectedFiles)
    setFiles((prev) => [...prev, ...newFiles])
  }, [])

  // 点击上传区域
  const handleClick = () => {
    folderInputRef.current?.click()
  }

  // 文件夹输入变化
  const handleFolderInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files)
    // 重置input，允许重复选择同一文件夹
    if (folderInputRef.current) {
      folderInputRef.current.value = ""
    }
  }

  // 拖拽进入
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  // 拖拽离开
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  // 拖拽悬停
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  // 拖拽放下
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    
    const droppedFiles = e.dataTransfer.files
    handleFileSelect(droppedFiles)
  }

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i]
  }

  // 从文件列表中提取文件夹信息（只显示根文件夹）
  const getFolders = () => {
    const folderMap = new Map<string, { path: string; fileCount: number; totalSize: number }>()
    
    files.forEach((file) => {
      const relativePath = (file as any).webkitRelativePath || file.name
      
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

    if (uploadType === "local" && files.length === 0) {
      alert("请选择要上传的文件")
      return
    }

    if (uploadType === "link" && !publicLink.trim()) {
      alert("请输入公共链接地址")
      return
    }

    // 设置上传状态
    setIsUploading(true)

    // 获取现有的模型列表
    const existingModels = JSON.parse(
      localStorage.getItem("modelRepo") || "[]"
    )

    try {
      // 为每个文件创建一个模型条目
      if (uploadType === "local" && files.length > 0) {
        // 配置 S3 存储
        const storageConfig: StorageConfig = {
          region: "auto",
          endpoint: "http://192.168.2.4:9000",
          accessKeyId: "jcJD6MuKOh9ETydLRXg2",
          secretAccessKey: "2ewS5UrYAdJTHnz8uMoqLclkpIy1FaVERO7vPx6K",
          bucketName: "tensor-os-dev",
        }

        // 创建 S3Provider 实例
        const s3Provider = new S3Provider(storageConfig)

        // 文件夹上传：将所有文件作为一个模型条目
        if (files.length > 0) {
          // 显示进度弹窗
          setShowProgressDialog(true)
          setUploadProgress(0)
          setUploadedCount(0)
          
          // 上传所有文件并保留文件夹结构
          const uploadedFiles = []
          const totalFiles = files.length
          
          for (let i = 0; i < files.length; i++) {
            const file = files[i]
            // 更新当前上传的文件名
            setCurrentFile(file.name)
            
            // 获取文件类型
            const contentType = file.type || "application/octet-stream"
            
            // 获取文件的相对路径（保留文件夹结构）
            const relativePath = (file as any).webkitRelativePath || file.name
            
            // 上传文件到 S3，保留完整的文件夹结构和文件名
            // 将完整的相对路径（包括文件夹和文件名）作为 filename 传递
            // folder 只包含模型的基础路径
            const result = await s3Provider.uploadFile({
              file: file,
              filename: relativePath, // 完整的相对路径，包括文件夹和文件名
              contentType: contentType,
              folder: `models/${modelName}`, // 基础路径，完整的文件路径会在 filename 中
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
            fileName: files[0].name, // 主文件名
            fileSize: totalSize,
            fileUrl: uploadedFiles[0]?.fileUrl,
            fileKey: uploadedFiles[0]?.fileKey, // 主文件的 key，用于构建文件树
            files: uploadedFiles, // 保存所有文件信息
            status: "已上传",
            baseModel: "-",
            source: "本地上传",
            uploadType: "local",
            uploadMode: "folder",
            createdAt: new Date().toISOString(),
          }

          localStorage.setItem(
            "modelRepo",
            JSON.stringify([...existingModels, newModel])
          )
        }
      } else if (uploadType === "link" && publicLink) {
        // 公共链接上传
        const newModel = {
          id: `model-${Date.now()}`,
          name: modelName,
          fileName: publicLink,
          fileSize: 0,
          fileUrl: publicLink, // 公共链接直接作为 URL
          status: "已上传",
          baseModel: "-",
          source: "公共链接",
          uploadType: "link",
          createdAt: new Date().toISOString(),
        }

        localStorage.setItem(
          "modelRepo",
          JSON.stringify([...existingModels, newModel])
        )
      }

      // 触发自定义事件，通知模型仓库页面更新
      window.dispatchEvent(new Event("modelRepoUpdated"))

      // 延迟关闭进度弹窗并跳转
      setTimeout(() => {
        setShowProgressDialog(false)
        router.push("/workbench/customization/modelrepo")
      }, 500)
    } catch (error) {
      console.error("上传文件失败:", error)
      setShowProgressDialog(false)
      alert(`上传文件失败: ${error instanceof Error ? error.message : "未知错误"}`)
    } finally {
      setIsUploading(false)
    }
  }

  // 处理取消
  const handleCancel = () => {
    router.back()
  }

  return (
    <div className="space-y-6 h-full">
      {/* 返回按钮和标题 */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => router.back()}
          className="flex items-center justify-center w-8 h-8 hover:bg-gray-100 rounded-md transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-lg text-gray-600">模型仓库</span>
      </div>

      <h1 className="text-3xl font-bold text-center">模型上传</h1>

      <Card className="h-120">
        <CardContent className="p-6">
          <FieldGroup>
            {/* 模型名称 */}
            <Field>
              <FieldLabel htmlFor="model-name">
                模型名称 <span className="text-red-500">*</span>
              </FieldLabel>
              <Input
                id="model-name"
                type="text"
                placeholder="请输入"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
              />
            </Field>

            {/* 模型文件 */}
            <Field>
              <FieldLabel>
                模型文件 <span className="text-red-500">*</span>
              </FieldLabel>
              <div className="space-y-3">
                {/* 上传方式选择 */}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant={uploadType === "local" ? "default" : "outline"}
                    onClick={() => setUploadType("local")}
                    className="flex-1"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    本地上传
                  </Button>
                  <Button
                    type="button"
                    variant={uploadType === "link" ? "default" : "outline"}
                    onClick={() => setUploadType("link")}
                    className="flex-1"
                  >
                    <Link2 className="h-4 w-4 mr-2" />
                    公共链接上传
                  </Button>
                </div>

                {/* 本地上传区域 */}
                {uploadType === "local" && (
                  <div className="space-y-3">
                    {/* 隐藏的文件夹输入 */}
                    <input
                      ref={folderInputRef}
                      type="file"
                      {...({ webkitdirectory: "" } as any)}
                      multiple
                      className="hidden"
                      onChange={handleFolderInputChange}
                    />
                    
                    {/* 上传区域 */}
                    <div
                      onClick={handleClick}
                      onDragEnter={handleDragEnter}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`
                        border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
                        transition-colors min-h-[240px] flex flex-col items-center justify-center
                        ${isDragging 
                          ? "border-blue-500 bg-blue-50" 
                          : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                        }
                      `}
                    >
                      <Folder className={`h-12 w-12 mx-auto mb-3 ${isDragging ? "text-blue-500" : "text-gray-400"}`} />
                      <p className="text-sm text-gray-600 mb-2">
                        点击或拖拽文件夹到此区域上传
                      </p>
                      <p className="text-xs text-gray-400">
                        将保留文件夹结构
                      </p>
                    </div>

                    {/* 已选择的文件夹列表 */}
                    {files.length > 0 && (
                      <div className="space-y-2 py-3">
                        <p className="text-sm text-gray-600 font-medium">
                          已选择文件夹 ({getFolders().length})
                        </p>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {getFolders().map((folder, index) => (
                            <div
                              key={`${folder.path}-${index}`}
                              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <Folder className="h-5 w-5 text-blue-500 shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-gray-900 truncate">
                                    {folder.path}
                                  </p>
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

                {/* 公共链接上传区域 */}
                {uploadType === "link" && (
                  <div className="space-y-2">
                    <Input
                      type="url"
                      placeholder="请输入公共链接地址"
                      value={publicLink}
                      onChange={(e) => setPublicLink(e.target.value)}
                    />
                    <FieldDescription>
                      请输入可公开访问的模型文件链接
                    </FieldDescription>
                  </div>
                )}
              </div>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {/* 底部确认区域 */}
      <div className="space-y-4">
        {/* 同意条款和操作按钮 */}
        <div className="flex items-center justify-between gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
          </label>

          <div className="flex items-center gap-6 fixed right-10 bottom-10">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              className="px-6"
            >
              取消
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isUploading}
              className="px-6 bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? "上传中..." : "确认"}
            </Button>
          </div>
        </div>
      </div>

      {/* 上传进度弹窗 */}
      {showProgressDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-96 max-w-[90vw]">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">上传进度</h3>
                {uploadProgress === 100 && (
                  <div className="text-green-500 text-sm">✓ 完成</div>
                )}
              </div>
              
              {/* 进度条 */}
              <div className="space-y-2">
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{uploadProgress}%</span>
                  <span>{uploadedCount} / {files.length} 个文件</span>
                </div>
              </div>
              
              {/* 当前上传的文件 */}
              {currentFile && (
                <div className="text-sm text-gray-500 truncate">
                  正在上传: {currentFile}
                </div>
              )}
              
              {/* 上传完成提示 */}
              {uploadProgress === 100 && (
                <div className="text-center text-sm text-gray-600">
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
