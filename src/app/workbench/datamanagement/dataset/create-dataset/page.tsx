"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Upload, Info, Link2, Folder } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field"
import { Card, CardContent } from "@/src/components/ui/card"
import { useDrag } from "@/src/app/hooks/useDrag"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { formatDateTime } from "@/src/utils/formatdatetime"
import { formatFileSize } from "@/src/utils/formatfilesize"

export default function CreateDatasetPage() {
    // 数据上传
  const [version, setVersion] = useState("V1")
  const [uploadType, setUploadType] = useState<"local" | "link" | null>(null)
  const [publicLink, setPublicLink] = useState("")
  const [isUploading, setIsUploading] = useState(false)
  const [showProgressDialog, setShowProgressDialog] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [currentFile, setCurrentFile] = useState("")
  const [uploadedCount, setUploadedCount] = useState(0)

  const router = useRouter()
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
    } = useDrag()

  // 基本信息
  const [datasetName, setDatasetName] = useState("")
  const [description, setDescription] = useState("")
  const maxDescriptionLength = 300

  // 用途与格式
  const [dataUsage, setDataUsage] = useState<"fineTuning" | "batchInference">("fineTuning")
  const [dataFormat, setDataFormat] = useState<"textGeneration" | "visualUnderstanding" | "vectorization">("textGeneration")
  const [textGenerationType, setTextGenerationType] = useState<"sft" | "dpo" | "pretrain">("sft")
  const [visualUnderstandingType, setVisualUnderstandingType] = useState<"sft" | "dpo">("sft")
  const [vectorizationType, setVectorizationType] = useState<"sft">("sft")

  // 处理数据格式切换
  const handleDataFormatChange = (format: "textGeneration" | "visualUnderstanding" | "vectorization") => {
    setDataFormat(format)
    // 切换格式时重置对应的类型选择
    if (format === "textGeneration") {
      setTextGenerationType("sft")
    } else if (format === "visualUnderstanding") {
      setVisualUnderstandingType("sft")
    } else if (format === "vectorization") {
      setVectorizationType("sft")
    }
  }

  // 获取文件夹列表
  const getFolders = () => {
    const folderMap = new Map<string, { path: string; fileCount: number; totalSize: number }>()
    
    selectedFiles.forEach((file) => {
      const relativePath = (file as any).webkitRelativePath || file.name
      const folderPath = relativePath.includes("/") 
        ? relativePath.substring(0, relativePath.lastIndexOf("/"))
        : "/"
      
      if (!folderMap.has(folderPath)) {
        folderMap.set(folderPath, {
          path: folderPath,
          fileCount: 0,
          totalSize: 0,
        })
      }
      
      const folder = folderMap.get(folderPath)!
      folder.fileCount++
      folder.totalSize += file.size
    })
    
    return Array.from(folderMap.values()).sort((a, b) => a.path.localeCompare(b.path))
  }

  // 生成数据集ID
  const generateDatasetId = (): string => {
    const timestamp = new Date().toISOString().replace(/[-:T]/g, '').split('.')[0]
    const randomStr = Math.random().toString(36).substring(2, 7)
    return `ds-${timestamp}-${randomStr}`
  }

  // 获取数据格式显示字符串
  const getDataFormatDisplay = (): string => {
    // 数据用途
    const usageText = dataUsage === "fineTuning" ? "模型精调" : "批量推理"
    
    // 数据格式
    let formatText = ""
    if (dataFormat === "textGeneration") {
      formatText = "文本生成"
    } else if (dataFormat === "visualUnderstanding") {
      formatText = "视觉理解"
    } else if (dataFormat === "vectorization") {
      formatText = "向量化"
    }
    
    // 具体类型
    let typeText = ""
    if (dataFormat === "textGeneration") {
      if (textGenerationType === "sft") {
        typeText = "SFT精调"
      } else if (textGenerationType === "dpo") {
        typeText = "直接偏好学习"
      } else if (textGenerationType === "pretrain") {
        typeText = "继续预训练"
      }
    } else if (dataFormat === "visualUnderstanding") {
      if (visualUnderstandingType === "sft") {
        typeText = "SFT精调"
      } else if (visualUnderstandingType === "dpo") {
        typeText = "视觉理解-DPO"
      }
    } else if (dataFormat === "vectorization") {
      typeText = "SFT精调"
    }
    
    return `${usageText} · ${formatText} > ${typeText}`
  }

  // 处理提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // 验证必填项
    if (!datasetName.trim()) {
      alert("请输入数据集名称")
      return
    }

    if (!uploadType) {
      alert("请选择上传方式")
      return
    }

    if (uploadType === "local" && selectedFiles.length === 0) {
      alert("请上传数据集文件")
      return
    }

    if (uploadType === "link" && !publicLink.trim()) {
      alert("请输入公共链接地址")
      return
    }

    // 设置上传状态
    setIsUploading(true)

    try {
      // 处理公共链接
      let processedPublicLink = publicLink.trim()
      
      // 如果是公共链接匹配
      if (uploadType === "link" && processedPublicLink) {
        // 显示进度弹窗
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
              datasetName.toLowerCase().replace(/\s+/g, "-"), // 仓库名称：转换为小写并替换空格
              `数据集仓库: ${datasetName}`, // 描述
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

            // 获取迁移后的 commit hash（用于版本快照）
            let commitHash: string | null = null
            try {
              setCurrentFile("正在获取版本信息...")
              const branches = await giteaService.getBranches(
                result.repository.owner.username,
                result.repository.name
              )
              // 获取 main 或 master 分支的最新 commit hash
              const mainBranch = branches.find(b => b.name === "main") || branches.find(b => b.name === "master") || branches[0]
              if (mainBranch && mainBranch.commit) {
                commitHash = mainBranch.commit.id
                console.log("✓ 获取 commit hash 成功:", commitHash)
              }
            } catch (error) {
              console.warn("获取 commit hash 失败，将使用分支名称:", error)
            }

            // 生成数据集ID
            const datasetId = generateDatasetId()
            const now = new Date()
            const formattedTime = formatDateTime(now)

            // 创建数据集对象
            const newDataset = {
              id: datasetId,
              name: datasetName.trim(),
              dataFormat: getDataFormatDisplay(),
              latestVersion: version,
              dataVolume: 0, // Git 仓库迁移，文件数量未知
              updateTime: formattedTime,
              createTime: formattedTime,
              creator: "当前用户", // TODO: 从用户信息获取
              description: description.trim(),
              uploadType: "link" as const,
              publicLink: processedPublicLink, // 保存原始公共链接
              // 保存 Gitea 仓库信息
              giteaRepo: {
                owner: result.repository.owner.username,
                repo: result.repository.name,
                htmlUrl: result.repository.html_url,
                cloneUrl: result.repository.clone_url,
              },
            }

            // 获取现有的数据集列表
            const existingDatasets = JSON.parse(
              localStorage.getItem("datasets") || "[]"
            )

            // 添加新数据集
            const updatedDatasets = [newDataset, ...existingDatasets]

            // 保存到 localStorage
            localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

            // 同时保存版本信息
            const storedVersions = JSON.parse(
              localStorage.getItem("datasetVersions") || "[]"
            )
            const newVersion = {
              datasetId: datasetId,
              version: version,
              description: description.trim(),
              uploadType: "link" as const,
              publicLink: processedPublicLink, // 保存原始公共链接
              commitHash: commitHash, // 保存 commit hash，用于版本快照
              createTime: formattedTime,
              updateTime: formattedTime,
              giteaRepo: {
                owner: result.repository.owner.username,
                repo: result.repository.name,
                htmlUrl: result.repository.html_url,
                cloneUrl: result.repository.clone_url,
              },
            }
            storedVersions.push(newVersion)
            localStorage.setItem("datasetVersions", JSON.stringify(storedVersions))

            // 关闭进度弹窗
            setShowProgressDialog(false)

            // 触发自定义事件，通知数据集列表页面更新
            window.dispatchEvent(new Event("datasetsUpdated"))

            // 提交成功后返回数据集列表
            router.push("/workbench/datamanagement/dataset")
            return
          }

          // 文件链接：创建仓库并上传文件
          setUploadProgress(10)
          setCurrentFile("正在创建 Gitea 仓库...")

          const result = await giteaService.createRepositoryWithFiles(
            datasetName.toLowerCase().replace(/\s+/g, "-"), // 仓库名称：转换为小写并替换空格
            `数据集仓库: ${datasetName}`, // 描述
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

          // 生成数据集ID
          const datasetId = generateDatasetId()
          const now = new Date()
          const formattedTime = formatDateTime(now)

          // 创建数据集对象
          const newDataset = {
            id: datasetId,
            name: datasetName.trim(),
            dataFormat: getDataFormatDisplay(),
            latestVersion: version,
            dataVolume: result.uploadedFiles.length,
            updateTime: formattedTime,
            createTime: formattedTime,
            creator: "当前用户", // TODO: 从用户信息获取
            description: description.trim(),
            uploadType: "link" as const,
            // 保存 Gitea 仓库信息
            giteaRepo: {
              owner: result.repository.owner.username,
              repo: result.repository.name,
              htmlUrl: result.repository.html_url,
              cloneUrl: result.repository.clone_url,
            },
          }

          // 获取现有的数据集列表
          const existingDatasets = JSON.parse(
            localStorage.getItem("datasets") || "[]"
          )

          // 添加新数据集
          const updatedDatasets = [newDataset, ...existingDatasets]

          // 保存到 localStorage
          localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

          // 获取上传后的 commit hash（用于版本快照）
          let commitHash: string | null = null
          try {
            const branches = await giteaService.getBranches(
              result.repository.owner.username,
              result.repository.name
            )
            // 获取 main 或 master 分支的最新 commit hash
            const mainBranch = branches.find(b => b.name === "main") || branches.find(b => b.name === "master") || branches[0]
            if (mainBranch && mainBranch.commit) {
              commitHash = mainBranch.commit.id
              console.log("✓ 获取 commit hash 成功:", commitHash)
            }
          } catch (error) {
            console.warn("获取 commit hash 失败，将使用分支名称:", error)
          }

          // 同时保存版本信息
          const storedVersions = JSON.parse(
            localStorage.getItem("datasetVersions") || "[]"
          )
          const newVersion = {
            datasetId: datasetId,
            version: version,
            description: description.trim(),
            uploadType: "link" as const,
            publicLink: processedPublicLink, // 保存原始公共链接
            commitHash: commitHash, // 保存 commit hash，用于版本快照
            createTime: formattedTime,
            updateTime: formattedTime,
            files: result.uploadedFiles.map((file: any) => ({
              fileName: file.path.split('/').pop() || file.path,
              filePath: file.path,
              fileSize: file.size || 0,
              fileUrl: file.url || result.repository.html_url,
              fileKey: file.path,
            })),
            giteaRepo: {
              owner: result.repository.owner.username,
              repo: result.repository.name,
              htmlUrl: result.repository.html_url,
              cloneUrl: result.repository.clone_url,
            },
          }
          storedVersions.push(newVersion)
          localStorage.setItem("datasetVersions", JSON.stringify(storedVersions))

          // 关闭进度弹窗
          setShowProgressDialog(false)

          // 触发自定义事件，通知数据集列表页面更新
          window.dispatchEvent(new Event("datasetsUpdated"))

          // 提交成功后返回数据集列表
          router.push("/workbench/datamanagement/dataset")
          return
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
              errorMessage += "3. 公共链接是否可以正常访问\n"
            }
          }
          
          alert(errorMessage)
          setIsUploading(false)
          return
        }
      }

      // 本地上传逻辑
      // 获取存储配置
      const storageConfig = getStorageConfig()
      const s3Provider = new S3Provider(storageConfig)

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
        const relativePath = (file as any).webkitRelativePath || file.name

        // 上传文件到 S3，保留完整的文件夹结构和文件名
        const result = await s3Provider.uploadFile({
          file: file,
          filename: relativePath, // 完整的相对路径，包括文件夹和文件名
          contentType: contentType,
          folder: `datasets/${datasetName}`, // 基础路径
        })

        uploadedFiles.push({
          fileName: file.name,
          filePath: relativePath,
          fileSize: file.size,
          fileUrl: result.url,
          fileKey: result.key,
        })

        // 更新进度
        const progress = Math.round(((i + 1) / totalFiles) * 100)
        setUploadProgress(progress)
        setUploadedCount(i + 1)
      }

      // 生成数据集ID
      const datasetId = generateDatasetId()
      const now = new Date()
      const formattedTime = formatDateTime(now)

      // 创建数据集对象
      const newDataset = {
        id: datasetId,
        name: datasetName.trim(),
        dataFormat: getDataFormatDisplay(),
        latestVersion: version,
        dataVolume: selectedFiles.length,
        updateTime: formattedTime, // 先使用创建时间
        createTime: formattedTime,
        creator: "当前用户", // TODO: 从用户信息获取
        description: description.trim(),
        files: uploadedFiles, // 保存文件信息，用于删除时从S3删除
        uploadType: "local" as const,
      }

      // 获取现有的数据集列表
      const existingDatasets = JSON.parse(
        localStorage.getItem("datasets") || "[]"
      )

      // 添加新数据集
      const updatedDatasets = [newDataset, ...existingDatasets]

      // 保存到 localStorage
      localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

      // 同时保存版本信息
      const storedVersions = JSON.parse(
        localStorage.getItem("datasetVersions") || "[]"
      )
      const newVersion = {
        datasetId: datasetId,
        version: version,
        description: description.trim(),
        uploadType: "local" as const,
        createTime: formattedTime,
        updateTime: formattedTime,
        files: uploadedFiles,
      }
      storedVersions.push(newVersion)
      localStorage.setItem("datasetVersions", JSON.stringify(storedVersions))

      // 关闭进度弹窗
      setShowProgressDialog(false)

      // 触发自定义事件，通知数据集列表页面更新
      window.dispatchEvent(new Event("datasetsUpdated"))

      // 提交成功后返回数据集列表
      router.push("/workbench/datamanagement/dataset")
    } catch (error) {
      console.error("上传文件失败:", error)
      setShowProgressDialog(false)
      alert(`上传文件失败: ${error instanceof Error ? error.message : "未知错误"}`)
    } finally {
      setIsUploading(false)
    }
  }

  // 处理返回
  const handleBack = () => {
    router.back()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* 头部 */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="h-9 w-9"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">创建数据集</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 基本信息 */}
          <Card>
            <CardContent className="pt-6">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="datasetName">
                    数据集名称
                    <span className="text-red-500 ml-1">*</span>
                  </FieldLabel>
                  <Input
                    id="datasetName"
                    placeholder="请输入数据集名称"
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    required
                  />
                </Field>

                <Field>
                  <div className="flex items-center justify-between">
                    <FieldLabel htmlFor="description">
                      数据集描述
                    </FieldLabel>
                    <span className="text-sm text-gray-500">
                      {description.length}/{maxDescriptionLength}
                    </span>
                  </div>
                  <textarea
                    id="description"
                    placeholder="请输入描述,如数据集的用途、简介等"
                    value={description}
                    onChange={(e) => {
                      if (e.target.value.length <= maxDescriptionLength) {
                        setDescription(e.target.value)
                      }
                    }}
                    className="w-full min-h-[100px] px-3 py-2 text-sm border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={4}
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          {/* 用途与格式 */}
          <Card>
            <CardContent className="pt-6">
              <FieldGroup>
                {/* 数据用途 */}
                <Field>
                  <FieldLabel>数据用途</FieldLabel>
                  <div className="flex gap-4">
                    <Button
                      type="button"
                      variant={dataUsage === "fineTuning" ? "default" : "outline"}
                      onClick={() => setDataUsage("fineTuning")}
                      className={dataUsage === "fineTuning" ? "bg-blue-600 hover:bg-blue-700" : ""}
                    >
                      模型精调
                    </Button>
                  </div>
                </Field>

                {/* 数据格式 */}
                <Field>
                  <FieldLabel>数据格式</FieldLabel>
                  <div className="flex gap-2 border-b">
                    <button
                      type="button"
                      onClick={() => handleDataFormatChange("textGeneration")}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                        dataFormat === "textGeneration"
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      文本生成
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDataFormatChange("visualUnderstanding")}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                        dataFormat === "visualUnderstanding"
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      视觉理解
                      <span className="ml-2 text-xs bg-green-100 text-green-600 px-1.5 py-0.5 rounded">Beta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDataFormatChange("vectorization")}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                        dataFormat === "vectorization"
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      向量化
                    </button>
                  </div>

                  {/* 文本生成选项 */}
                  {dataFormat === "textGeneration" && (
                    <div className="mt-4 space-y-4">
                      <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="textGenerationType"
                          value="sft"
                          checked={textGenerationType === "sft"}
                          onChange={(e) => setTextGenerationType(e.target.value as "sft")}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium">SFT 精调</div>
                          <div className="text-sm text-gray-500 mt-1">
                            对话角色和文本组成的单轮或多轮的对话数据
                          </div>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="textGenerationType"
                          value="dpo"
                          checked={textGenerationType === "dpo"}
                          onChange={(e) => setTextGenerationType(e.target.value as "dpo")}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium">直接偏好学习</div>
                          <div className="text-sm text-gray-500 mt-1">
                            单轮或多轮的对话文本及对应的偏好回答数据
                          </div>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="textGenerationType"
                          value="pretrain"
                          checked={textGenerationType === "pretrain"}
                          onChange={(e) => setTextGenerationType(e.target.value as "pretrain")}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium">继续预训练</div>
                          <div className="text-sm text-gray-500 mt-1">
                            无标注文本数据
                          </div>
                        </div>
                      </label>
                    </div>
                  )}

                  {/* 视觉理解选项 */}
                  {dataFormat === "visualUnderstanding" && (
                    <div className="mt-4 space-y-4">
                      <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="visualUnderstandingType"
                          value="sft"
                          checked={visualUnderstandingType === "sft"}
                          onChange={(e) => setVisualUnderstandingType(e.target.value as "sft")}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium">SFT 精调</div>
                          <div className="text-sm text-gray-500 mt-1">
                            对话角色和图文组成的单轮或多轮的对话数据
                          </div>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="visualUnderstandingType"
                          value="dpo"
                          checked={visualUnderstandingType === "dpo"}
                          onChange={(e) => setVisualUnderstandingType(e.target.value as "dpo")}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium">视觉理解-DPO</div>
                          <div className="text-sm text-gray-500 mt-1">
                            视觉理解-DPO
                          </div>
                        </div>
                      </label>
                    </div>
                  )}

                  {/* 向量化选项 */}
                  {dataFormat === "vectorization" && (
                    <div className="mt-4 space-y-4">
                      <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="vectorizationType"
                          value="sft"
                          checked={vectorizationType === "sft"}
                          onChange={(e) => setVectorizationType(e.target.value as "sft")}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium">SFT 精调</div>
                          <div className="text-sm text-gray-500 mt-1">
                            用户问题和正负例文本数据
                          </div>
                        </div>
                      </label>
                    </div>
                  )}
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          {/* 数据上传 */}
          <Card>
            <CardContent className="pt-6">
              <FieldGroup>
                <Field>
                  <div className="flex items-center gap-2">
                    <FieldLabel>版本号</FieldLabel>
                    <Info className="h-4 w-4 text-gray-400" />
                  </div>
                  <Input
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="w-32"
                  />
                </Field>

                <Field>
                  <FieldLabel>
                    文件上传
                    <span className="text-red-500 ml-1">*</span>
                  </FieldLabel>
                  <div className="space-y-3">
                    {/* 上传方式选择 */}
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant={uploadType === "local" ? "default" : "outline"}
                        onClick={() => setUploadType("local")}
                        className={`flex-1 ${
                          uploadType === "local" 
                            ? "bg-gray-900 hover:bg-gray-800 text-white" 
                            : ""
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
                          uploadType === "link" 
                            ? "bg-gray-900 hover:bg-gray-800 text-white" 
                            : ""
                        }`}
                      >
                        <Link2 className="h-4 w-4 mr-2" />
                        公共链接匹配
                      </Button>
                    </div>

                    {/* 本地上传区域 */}
                    {uploadType === "local" && (
                      <div className="space-y-3">
                        {/* 隐藏的文件夹输入 */}
                        <input
                          ref={fileInputRef}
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
                        {selectedFiles.length > 0 && (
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

                    {/* 公共链接匹配区域 */}
                    {uploadType === "link" && (
                      <div className="space-y-2">
                        <Input
                          type="url"
                          placeholder="请输入公共链接地址"
                          value={publicLink}
                          onChange={(e) => setPublicLink(e.target.value)}
                        />
                        <FieldDescription>
                          请输入可公开访问的数据集文件链接
                        </FieldDescription>
                      </div>
                    )}

                  </div>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          {/* 提交按钮 */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
            >
              取消
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={isUploading}
            >
              {isUploading ? "上传中..." : "创建数据集"}
            </Button>
          </div>
        </form>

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
                    <span>{uploadedCount} / {selectedFiles.length} 个文件</span>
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
    </div>
  )
}
