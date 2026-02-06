"use client"

import { useState, useEffect } from "react"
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

export default function ModelRepoPage() {
  const router = useRouter()
  const [showTutorial, setShowTutorial] = useState(true)
  const [models, setModels] = useState<Model[]>([])

  const onHideTutorial = () => {
    setShowTutorial(false)
    localStorage.setItem("setShowTutorial", "false")
  }
  
  useEffect(() => {
    const loadModels = () => {
      const storedModels = localStorage.getItem("modelRepo")
      if(storedModels){
        try {
          setModels(JSON.parse(storedModels))
        } catch (error) {
          console.error("Failed to parse models from localStorage:", error)
        }
      } else {
        setModels([])
      }
    }
    loadModels()

    // 监听storage事件，以便在从上传页面返回时自动更新
    window.addEventListener("storage", loadModels)
    // 也监听自定义事件（同页面内的更新）
    window.addEventListener("modelRepoUpdated", loadModels)
    // 监听页面可见性变化，当页面重新获得焦点时更新
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadModels()
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    // 监听页面焦点，当页面重新获得焦点时更新
    window.addEventListener("focus", loadModels)

    return () => {
      window.removeEventListener("storage", loadModels)
      window.removeEventListener("modelRepoUpdated", loadModels)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("focus", loadModels)
    }
  }, [])

  // 点击模型卡片跳转到详情页
  const handleClickModel = (modelId: string) => {
    router.push(`/workbench/customization/modelrepo/${modelId}`)
  }

  // 删除模型
  const handleDeleteModel = async (modelId: string) => {
    try {
      // 先找到要删除的模型（用于后续删除S3文件）
      const modelToDelete = models.find((model) => model.id === modelId)

      if (!modelToDelete) {
        console.warn("未找到要删除的模型")
        return
      }

      // 先立即从 UI 中移除，提供即时反馈
      const updatedModels = models.filter((model) => model.id !== modelId)
      setModels(updatedModels)
      localStorage.setItem("modelRepo", JSON.stringify(updatedModels))

      // 如果是本地上传的模型，需要从 S3 删除文件
      if (modelToDelete.uploadType === "local") {
        try {
          // 获取存储配置（从环境变量）
          const storageConfig = getStorageConfig()

          // 创建 S3Provider 实例
          const s3Provider = new S3Provider(storageConfig)
          
          // 如果是文件夹上传，删除所有文件
          if (modelToDelete.uploadMode === "folder" && modelToDelete.files && modelToDelete.files.length > 0) {
            // 删除文件夹中的所有文件
            const deletePromises = modelToDelete.files.map(async (file) => {
              try {
                await s3Provider.deleteFile(file.fileKey)
                console.log("S3 文件删除成功:", file.fileKey)
                return true
              } catch (error) {
                console.error(`删除文件失败 ${file.fileKey}:`, error)
                return false
              }
            })
            
            const results = await Promise.all(deletePromises)
            const successCount = results.filter(r => r).length
            console.log(`成功删除 ${successCount}/${modelToDelete.files.length} 个文件`)
          } else if (modelToDelete.fileKey) {
            // 单个文件上传，删除单个文件
          await s3Provider.deleteFile(modelToDelete.fileKey)
          console.log("S3 文件删除成功:", modelToDelete.fileKey)
          }
        } catch (s3Error) {
          console.error("删除 S3 文件失败:", s3Error)
          // 即使 S3 删除失败，模型记录已经从 UI 中移除了
          // 可以选择是否提示用户
        }
      }

      // 如果是公共链接匹配的模型，需要从 Gitea 删除仓库
      if (modelToDelete.uploadType === "link" && (modelToDelete as any).giteaRepo) {
        try {
          // 导入 Gitea 服务
          const { giteaService } = await import("@/src/services/gitea")
          
          const giteaRepo = (modelToDelete as any).giteaRepo
          if (giteaRepo.owner && giteaRepo.repo) {
            await giteaService.deleteRepository(giteaRepo.owner, giteaRepo.repo)
            console.log("✓ Gitea 仓库删除成功:", `${giteaRepo.owner}/${giteaRepo.repo}`)
          }
        } catch (giteaError) {
          console.error("删除 Gitea 仓库失败:", giteaError)
          // 即使 Gitea 删除失败，模型记录已经从 UI 中移除了
          // 可以选择是否提示用户
          if (giteaError instanceof Error) {
            console.error("错误详情:", giteaError.message)
          }
        }
      }

      // 触发更新事件
      window.dispatchEvent(new Event("modelRepoUpdated"))
    } catch (error) {
      console.error("删除模型失败:", error)
      // 如果删除失败，重新加载模型列表
      const storedModels = localStorage.getItem("modelRepo")
      if (storedModels) {
        try {
          setModels(JSON.parse(storedModels))
        } catch (e) {
          console.error("重新加载模型列表失败:", e)
        }
      }
      alert("删除模型失败，请重试")
    }
  }

  return (
    <div className="space-y-6">
      {/* 顶部标题区域 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">模型仓库</h1>
           
          </div>
          {showTutorial && localStorage.getItem("setShowTutorial") !== "false" && (
            <button
              onClick={() => onHideTutorial()}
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

  
      {showTutorial && localStorage.getItem("setShowTutorial") !== "false" &&(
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

      {/* 操作区域 */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/workbench/customization/modelrepo/upload">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Upload className="h-4 w-4 mr-2" />
              模型上传
            </Button>
          </Link>
          <div className="flex items-center border rounded-md">    
          </div>
        </div>

        {/* 搜索栏 */}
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
