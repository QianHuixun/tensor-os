"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { useDrag } from "@/src/app/hooks/useDrag"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { formatDateTime } from "@/src/lib/utils/formatdatetime"
import { BasicInfoCard } from "@/src/app/workbench/datamanagement/dataset/create-dataset/components/BasicInfoCard"
import { DataFormatCard } from "@/src/app/workbench/datamanagement/dataset/create-dataset/components/DataFormatCard"
import { UploadCard } from "@/src/app/workbench/datamanagement/dataset/create-dataset/components/UploadCard"
import { UploadProgressDialog } from "@/src/app/workbench/datamanagement/dataset/create-dataset/components/UploadProgressDialog"
import {
  type DataFormat,
  type DataUsage,
  type TextGenerationType,
  type VectorizationType,
  type VisualUnderstandingType,
  generateDatasetId,
  getDataFormatDisplay,
  getFolders,
} from "@/src/app/workbench/datamanagement/dataset/create-dataset/utils"

export default function CreateDatasetPage() {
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

  const [datasetName, setDatasetName] = useState("")
  const [description, setDescription] = useState("")
  const maxDescriptionLength = 300

  const [dataUsage, setDataUsage] = useState<DataUsage>("fineTuning")
  const [dataFormat, setDataFormat] = useState<DataFormat>("textGeneration")
  const [textGenerationType, setTextGenerationType] = useState<TextGenerationType>("sft")
  const [visualUnderstandingType, setVisualUnderstandingType] = useState<VisualUnderstandingType>("sft")
  const [vectorizationType, setVectorizationType] = useState<VectorizationType>("sft")

  const handleDataFormatChange = (format: DataFormat) => {
    setDataFormat(format)
    if (format === "textGeneration") {
      setTextGenerationType("sft")
    } else if (format === "visualUnderstanding") {
      setVisualUnderstandingType("sft")
    } else if (format === "vectorization") {
      setVectorizationType("sft")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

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

    setIsUploading(true)

    try {
      const processedPublicLink = publicLink.trim()

      if (uploadType === "link" && processedPublicLink) {
        setShowProgressDialog(true)
        setUploadProgress(0)
        setCurrentFile("正在创建 Gitea 仓库...")

        try {
          const { giteaService } = await import("@/src/services/gitea")

          const isGitRepo = processedPublicLink.endsWith(".git") || processedPublicLink.includes("/.git")

          if (isGitRepo) {
            setUploadProgress(10)
            setCurrentFile("正在迁移 Git 仓库到 Gitea...")

            const result = await giteaService.createRepositoryWithFiles(
              datasetName.toLowerCase().replace(/\s+/g, "-"),
              `数据集仓库: ${datasetName}`,
              [processedPublicLink],
              {
                private: false,
                branch: "main",
              },
              (current, total) => {
                setUploadProgress(30 + Math.round((current / total) * 70))
                setCurrentFile(`正在迁移仓库... ${current}/${total}`)
              }
            )

            setUploadProgress(100)
            setCurrentFile("迁移完成")

            let commitHash: string | null = null
            try {
              setCurrentFile("正在获取版本信息...")
              const branches = await giteaService.getBranches(
                result.repository.owner.username,
                result.repository.name
              )
              const mainBranch =
                branches.find((b) => b.name === "main") ||
                branches.find((b) => b.name === "master") ||
                branches[0]
              if (mainBranch && mainBranch.commit) {
                commitHash = mainBranch.commit.id
                console.log("✓ 获取 commit hash 成功:", commitHash)
              }
            } catch (error) {
              console.warn("获取 commit hash 失败，将使用分支名称:", error)
            }

            const datasetId = generateDatasetId()
            const now = new Date()
            const formattedTime = formatDateTime(now)

            const newDataset = {
              id: datasetId,
              name: datasetName.trim(),
              dataFormat: getDataFormatDisplay({
                dataUsage,
                dataFormat,
                textGenerationType,
                visualUnderstandingType,
                vectorizationType,
              }),
              latestVersion: version,
              dataVolume: 0,
              updateTime: formattedTime,
              createTime: formattedTime,
              creator: "当前用户",
              description: description.trim(),
              uploadType: "link" as const,
              publicLink: processedPublicLink,
              giteaRepo: {
                owner: result.repository.owner.username,
                repo: result.repository.name,
                htmlUrl: result.repository.html_url,
                cloneUrl: result.repository.clone_url,
              },
            }

            const existingDatasets = JSON.parse(localStorage.getItem("datasets") || "[]")
            const updatedDatasets = [newDataset, ...existingDatasets]
            localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

            const storedVersions = JSON.parse(localStorage.getItem("datasetVersions") || "[]")
            const newVersion = {
              datasetId: datasetId,
              version: version,
              description: description.trim(),
              uploadType: "link" as const,
              publicLink: processedPublicLink,
              commitHash: commitHash,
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

            setShowProgressDialog(false)
            window.dispatchEvent(new Event("datasetsUpdated"))
            router.push("/workbench/datamanagement/dataset")
            return
          }

          setUploadProgress(10)
          setCurrentFile("正在创建 Gitea 仓库...")

          const result = await giteaService.createRepositoryWithFiles(
            datasetName.toLowerCase().replace(/\s+/g, "-"),
            `数据集仓库: ${datasetName}`,
            [processedPublicLink],
            {
              private: false,
              branch: "main",
            },
            (current, total) => {
              const progress = 10 + Math.round((current / total) * 90)
              setUploadProgress(progress)
              setCurrentFile(`正在上传文件 ${current}/${total}...`)
            }
          )

          setUploadProgress(100)
          setCurrentFile("上传完成")

          const datasetId = generateDatasetId()
          const now = new Date()
          const formattedTime = formatDateTime(now)

          const newDataset = {
            id: datasetId,
            name: datasetName.trim(),
            dataFormat: getDataFormatDisplay({
              dataUsage,
              dataFormat,
              textGenerationType,
              visualUnderstandingType,
              vectorizationType,
            }),
            latestVersion: version,
            dataVolume: result.uploadedFiles.length,
            updateTime: formattedTime,
            createTime: formattedTime,
            creator: "当前用户",
            description: description.trim(),
            uploadType: "link" as const,
            giteaRepo: {
              owner: result.repository.owner.username,
              repo: result.repository.name,
              htmlUrl: result.repository.html_url,
              cloneUrl: result.repository.clone_url,
            },
          }

          const existingDatasets = JSON.parse(localStorage.getItem("datasets") || "[]")
          const updatedDatasets = [newDataset, ...existingDatasets]
          localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

          let commitHash: string | null = null
          try {
            const branches = await giteaService.getBranches(
              result.repository.owner.username,
              result.repository.name
            )
            const mainBranch =
              branches.find((b) => b.name === "main") ||
              branches.find((b) => b.name === "master") ||
              branches[0]
            if (mainBranch && mainBranch.commit) {
              commitHash = mainBranch.commit.id
              console.log("✓ 获取 commit hash 成功:", commitHash)
            }
          } catch (error) {
            console.warn("获取 commit hash 失败，将使用分支名称:", error)
          }

          const storedVersions = JSON.parse(localStorage.getItem("datasetVersions") || "[]")
          const newVersion = {
            datasetId: datasetId,
            version: version,
            description: description.trim(),
            uploadType: "link" as const,
            publicLink: processedPublicLink,
            commitHash: commitHash,
            createTime: formattedTime,
            updateTime: formattedTime,
            files: result.uploadedFiles.map((file) => ({
              fileName: file.path.split("/").pop() || file.path,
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

          setShowProgressDialog(false)
          window.dispatchEvent(new Event("datasetsUpdated"))
          router.push("/workbench/datamanagement/dataset")
          return
        } catch (error) {
          console.error("创建 Gitea 仓库失败:", error)
          setShowProgressDialog(false)

          let errorMessage = "创建 Gitea 仓库失败\n\n"

          if (error instanceof Error) {
            errorMessage += `错误: ${error.message}\n\n`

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

      const storageConfig = getStorageConfig()
      const s3Provider = new S3Provider(storageConfig)

      setShowProgressDialog(true)
      setUploadProgress(0)
      setUploadedCount(0)

      const uploadedFiles = []
      const totalFiles = selectedFiles.length

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i]
        setCurrentFile(file.name)

        const contentType = file.type || "application/octet-stream"
        const fileWithPath = file as File & { webkitRelativePath?: string }
        const relativePath = fileWithPath.webkitRelativePath || file.name

        const result = await s3Provider.uploadFile({
          file: file,
          filename: relativePath,
          contentType: contentType,
          folder: `datasets/${datasetName}`,
        })

        uploadedFiles.push({
          fileName: file.name,
          filePath: relativePath,
          fileSize: file.size,
          fileUrl: result.url,
          fileKey: result.key,
        })

        const progress = Math.round(((i + 1) / totalFiles) * 100)
        setUploadProgress(progress)
        setUploadedCount(i + 1)
      }

      const datasetId = generateDatasetId()
      const now = new Date()
      const formattedTime = formatDateTime(now)

      const newDataset = {
        id: datasetId,
        name: datasetName.trim(),
        dataFormat: getDataFormatDisplay({
          dataUsage,
          dataFormat,
          textGenerationType,
          visualUnderstandingType,
          vectorizationType,
        }),
        latestVersion: version,
        dataVolume: selectedFiles.length,
        updateTime: formattedTime,
        createTime: formattedTime,
        creator: "当前用户",
        description: description.trim(),
        files: uploadedFiles,
        uploadType: "local" as const,
      }

      const existingDatasets = JSON.parse(localStorage.getItem("datasets") || "[]")
      const updatedDatasets = [newDataset, ...existingDatasets]
      localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

      const storedVersions = JSON.parse(localStorage.getItem("datasetVersions") || "[]")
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

      setShowProgressDialog(false)
      window.dispatchEvent(new Event("datasetsUpdated"))
      router.push("/workbench/datamanagement/dataset")
    } catch (error) {
      console.error("上传文件失败:", error)
      setShowProgressDialog(false)
      alert(`上传文件失败: ${error instanceof Error ? error.message : "未知错误"}`)
    } finally {
      setIsUploading(false)
    }
  }

  const handleBack = () => {
    router.back()
  }

  const handleDescriptionChange = (value: string) => {
    if (value.length <= maxDescriptionLength) {
      setDescription(value)
    }
  }

  const folders = getFolders(selectedFiles)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack} className="h-9 w-9">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">创建数据集</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <BasicInfoCard
            datasetName={datasetName}
            description={description}
            maxDescriptionLength={maxDescriptionLength}
            onDatasetNameChange={setDatasetName}
            onDescriptionChange={handleDescriptionChange}
          />

          <DataFormatCard
            dataUsage={dataUsage}
            dataFormat={dataFormat}
            textGenerationType={textGenerationType}
            visualUnderstandingType={visualUnderstandingType}
            vectorizationType={vectorizationType}
            onDataUsageChange={setDataUsage}
            onDataFormatChange={handleDataFormatChange}
            onTextGenerationTypeChange={setTextGenerationType}
            onVisualUnderstandingTypeChange={setVisualUnderstandingType}
            onVectorizationTypeChange={setVectorizationType}
          />

          <UploadCard
            version={version}
            onVersionChange={setVersion}
            uploadType={uploadType}
            onUploadTypeChange={setUploadType}
            publicLink={publicLink}
            onPublicLinkChange={setPublicLink}
            isDragging={isDragging}
            fileInputRef={fileInputRef}
            selectedFiles={selectedFiles}
            folders={folders}
            onClickUploadArea={handleClick}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onFolderInputChange={handleFolderInputChange}
          />

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={handleBack}>
              取消
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={isUploading}>
              {isUploading ? "上传中..." : "创建数据集"}
            </Button>
          </div>
        </form>

        <UploadProgressDialog
          open={showProgressDialog}
          uploadProgress={uploadProgress}
          uploadedCount={uploadedCount}
          totalFiles={selectedFiles.length}
          currentFile={currentFile}
        />
      </div>
    </div>
  )
}
