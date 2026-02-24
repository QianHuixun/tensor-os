"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Upload, Search, FileText, Box, Zap, CheckCircle2 } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card"
import OutlinedCard from "@/src/components/card"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { useRouter } from "next/navigation"
import { Model } from "@/src/lib/types"
import { formatDateTime_year_month_day } from "@/src/lib/utils/formatdatetime"
import { getModels, replaceModels } from "@/src/services/metadata"

export default function ModelRepoPage() {
  const router = useRouter()
  const [showTutorial, setShowTutorial] = useState(true)
  const [isTutorialCollapsed, setIsTutorialCollapsed] = useState(false)
  const [models, setModels] = useState<Model[]>([])

  const onHideTutorial = () => {
    setShowTutorial(false)
    setIsTutorialCollapsed(true)
    localStorage.setItem("setShowTutorial", "false")
  }

  useEffect(() => {
    const loadModels = async () => {
      try {
        const modelData = await getModels()
        setModels(modelData)
      } catch (error) {
        console.error("Failed to load models from database:", error)
        setModels([])
      }
    }

    const tutorialPreference = localStorage.getItem("setShowTutorial")
    setIsTutorialCollapsed(tutorialPreference === "false")

    void loadModels()

    const handleModelRepoUpdated = () => {
      void loadModels()
    }

    window.addEventListener("modelRepoUpdated", handleModelRepoUpdated)
    document.addEventListener("visibilitychange", handleModelRepoUpdated)
    window.addEventListener("focus", handleModelRepoUpdated)

    return () => {
      window.removeEventListener("modelRepoUpdated", handleModelRepoUpdated)
      document.removeEventListener("visibilitychange", handleModelRepoUpdated)
      window.removeEventListener("focus", handleModelRepoUpdated)
    }
  }, [])

  const handleClickModel = (modelId: string) => {
    router.push(`/workbench/customization/modelrepo/${modelId}`)
  }

  const handleDeleteModel = async (modelId: string) => {
    try {
      const modelToDelete = models.find((model) => model.id === modelId)

      if (!modelToDelete) {
        console.warn("未找到要删除的模型")
        return
      }

      const updatedModels = models.filter((model) => model.id !== modelId)
      setModels(updatedModels)
      await replaceModels(updatedModels)

      if (modelToDelete.uploadType === "local") {
        try {
          const storageConfig = getStorageConfig()
          const s3Provider = new S3Provider(storageConfig)

          if (modelToDelete.uploadMode === "folder" && modelToDelete.files && modelToDelete.files.length > 0) {
            const deletePromises = modelToDelete.files.map(async (file) => {
              try {
                await s3Provider.deleteFile(file.fileKey)
                return true
              } catch (error) {
                console.error(`删除文件失败 ${file.fileKey}:`, error)
                return false
              }
            })

            await Promise.all(deletePromises)
          } else if (modelToDelete.fileKey) {
            await s3Provider.deleteFile(modelToDelete.fileKey)
          }
        } catch (s3Error) {
          console.error("删除 S3 文件失败:", s3Error)
        }
      }

      if (modelToDelete.uploadType === "link" && modelToDelete.giteaRepo) {
        try {
          const { giteaService } = await import("@/src/services/gitea")
          const giteaRepo = modelToDelete.giteaRepo
          if (giteaRepo.owner && giteaRepo.repo) {
            await giteaService.deleteRepository(giteaRepo.owner, giteaRepo.repo)
          }
        } catch (giteaError) {
          console.error("删除 Gitea 仓库失败:", giteaError)
        }
      }

      window.dispatchEvent(new Event("modelRepoUpdated"))
    } catch (error) {
      console.error("删除模型失败:", error)
      try {
        const modelData = await getModels()
        setModels(modelData)
      } catch (reloadError) {
        console.error("重新加载模型列表失败:", reloadError)
      }
      alert("删除模型失败，请重试")
    }
  }

  const showTutorialPanel = showTutorial && !isTutorialCollapsed

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">模型仓库</h1>
          </div>
          {showTutorialPanel && (
            <button
              onClick={onHideTutorial}
              className="text-sm text-blue-600 hover:underline"
            >
              收起教程
            </button>
          )}
        </div>

        <p className="text-muted-foreground text-sm leading-relaxed">
          展示与管理您的自定义模型资产。支持从精调任务导入或手动上传模型,提供版本管理、量化压缩、评测、推理部署、增量训练等全链路能力入口
        </p>
      </div>

      {showTutorialPanel && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">第1步: 添加自定义模型</CardTitle>
              <CardDescription className="text-xs">
                支持将平台精调产物导出,或上传TOS 中符合规范的模型文件至模型仓库
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <Box className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">精调模型</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <Upload className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">本地上传模型</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">第2步: 查看模型</CardTitle>
              <CardDescription className="text-xs">
                可查看自定义模型的基本信息、可部署版本列表和接入点信息等
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">概览信息</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <Zap className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">接入点信息</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">第3步: 管理与使用模型</CardTitle>
              <CardDescription className="text-xs">
                可对自定义模型进行量化压缩、推理、体验、评测和增量训练等操作
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">体验</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">评测</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">推理</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/workbench/customization/modelrepo/upload">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Upload className="h-4 w-4 mr-2" />
              模型上传
            </Button>
          </Link>
          <div className="flex items-center border rounded-md" />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="请输入"
              className="pl-9 w-64"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {models.length === 0 ? (
          <div className="col-span-3 flex flex-col items-center justify-center py-20">
            <FileText className="h-16 w-16 text-gray-300 mb-4" />
            <p className="text-gray-500">暂无模型数据</p>
          </div>
        ) : (
          models.map((model) => (
            <OutlinedCard
              key={model.id}
              modelName={model.name}
              createTime={formatDateTime_year_month_day(model.createdAt)}
              onDelete={() => handleDeleteModel(model.id)}
              onClick={() => handleClickModel(model.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}
