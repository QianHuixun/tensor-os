"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Upload, Search, FileText, Box, Zap, CheckCircle2 } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card"
import OutlinedCard from "@/src/components/card"
import { useRouter } from "next/navigation"
import { formatDateTime_year_month_day } from "@/src/lib/utils/formatdatetime"
import { useModelStore } from "@/src/lib/stores/model/model.store"

export default function ModelRepoPage() {
  const router = useRouter()
  const [showTutorial, setShowTutorial] = useState(true)
  const [isTutorialCollapsed, setIsTutorialCollapsed] = useState(false)

  const models = useModelStore((s) => s.models)
  const fetchModels = useModelStore((s) => s.fetchModels)
  const deleteModel = useModelStore((s) => s.deleteModel)

  const onHideTutorial = () => {
    setShowTutorial(false)
    setIsTutorialCollapsed(true)
    localStorage.setItem("setShowTutorial", "false")
  }

  useEffect(() => {
    const tutorialPreference = localStorage.getItem("setShowTutorial")
    setIsTutorialCollapsed(tutorialPreference === "false")

    void fetchModels()
  }, [fetchModels])

  const handleClickModel = (modelId: string) => {
    router.push(`/workbench/customization/modelrepo/${modelId}`)
  }

  const showTutorialPanel = showTutorial && !isTutorialCollapsed

  return (
    <div className="space-y-6 p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">模型仓库</h1>
          </div>
          {showTutorialPanel && (
            <button
              onClick={onHideTutorial}
              className="text-sm text-primary hover:underline"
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
                  <Box className="h-4 w-4 text-primary" />
                  <span className="text-sm">精调模型</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <Upload className="h-4 w-4 text-primary" />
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
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="text-sm">概览信息</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <Zap className="h-4 w-4 text-primary" />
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
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-sm">体验</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-sm">评测</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded-md">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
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
            <Button className="bg-primary hover:bg-primary/90">
              <Upload className="h-4 w-4 mr-2" />
              模型上传
            </Button>
          </Link>
          <div className="flex items-center border rounded-md" />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/80" />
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
            <FileText className="h-16 w-16 text-muted-foreground/60 mb-4" />
            <p className="text-muted-foreground">暂无模型数据</p>
          </div>
        ) : (
          models.map((model) => (
            <OutlinedCard
              key={model.id}
              modelName={model.name}
              createTime={formatDateTime_year_month_day(model.createdAt)}
              onDelete={() => deleteModel(model.id)}
              onClick={() => handleClickModel(model.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}
