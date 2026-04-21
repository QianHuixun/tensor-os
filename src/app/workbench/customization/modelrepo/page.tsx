"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Upload, Search, FileText, Box, Zap, CheckCircle2, RefreshCw } from "lucide-react"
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
  const [isTutorialCollapsed, setIsTutorialCollapsed] = useState(() => {
    if (typeof window === "undefined") return false
    return localStorage.getItem("setShowTutorial") === "false"
  })
  const [searchQuery, setSearchQuery] = useState("")

  const models = useModelStore((s) => s.models)
  const isLoading = useModelStore((s) => s.isLoading)
  const fetchModels = useModelStore((s) => s.fetchModels)
  const deleteModel = useModelStore((s) => s.deleteModel)

  const onHideTutorial = () => {
    setShowTutorial(false)
    setIsTutorialCollapsed(true)
    localStorage.setItem("setShowTutorial", "false")
  }

  useEffect(() => {
    void fetchModels()
  }, [fetchModels])

  const handleClickModel = (modelId: string) => {
    router.push(`/workbench/customization/modelrepo/${modelId}`)
  }

  const showTutorialPanel = showTutorial && !isTutorialCollapsed
  const filteredModels = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()
    if (!keyword) return models
    return models.filter((model) => {
      return (
        model.name.toLowerCase().includes(keyword) ||
        model.id.toLowerCase().includes(keyword) ||
        model.baseModel?.toLowerCase().includes(keyword)
      )
    })
  }, [models, searchQuery])

  return (
    <div className="console-page space-y-5">
      <div className="border-b border-[#e6eaf0] pb-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-[6px] border border-[#dbe7f6] bg-[#eef4ff] text-[#155db8]">
                <Box className="size-4" />
              </div>
              <h1 className="text-[22px] font-semibold text-[#171c26]">模型仓库</h1>
            </div>
            <p className="max-w-3xl text-[13px] leading-6 text-[#697386]">
              展示与管理自定义模型资产，支持精调导入、手动上传、版本管理和推理部署。
            </p>
          </div>
          {showTutorialPanel && (
            <button
              onClick={onHideTutorial}
              className="h-8 self-start rounded-[4px] px-2 text-[13px] font-medium text-[#155db8] hover:bg-[#eef4ff]"
            >
              收起教程
            </button>
          )}
        </div>
      </div>

      {showTutorialPanel && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Card className="gap-4 rounded-[6px] border-[#e6eaf0] bg-white py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <CardHeader className="gap-1 px-4">
              <CardTitle className="text-[15px] text-[#171c26]">第1步 添加模型</CardTitle>
              <CardDescription className="text-xs leading-5 text-[#697386]">
                导入精调产物，或上传符合规范的模型文件。
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-2">
                  <Box className="size-3.5 text-[#155db8]" />
                  <span className="text-[13px] text-[#334155]">精调模型</span>
                </div>
                <div className="flex items-center gap-2 rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-2">
                  <Upload className="size-3.5 text-[#155db8]" />
                  <span className="text-[13px] text-[#334155]">本地上传模型</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-4 rounded-[6px] border-[#e6eaf0] bg-white py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <CardHeader className="gap-1 px-4">
              <CardTitle className="text-[15px] text-[#171c26]">第2步 查看模型</CardTitle>
              <CardDescription className="text-xs leading-5 text-[#697386]">
                查看基本信息、可部署版本和接入点信息。
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-2">
                  <FileText className="size-3.5 text-[#155db8]" />
                  <span className="text-[13px] text-[#334155]">概览信息</span>
                </div>
                <div className="flex items-center gap-2 rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-2">
                  <Zap className="size-3.5 text-[#155db8]" />
                  <span className="text-[13px] text-[#334155]">接入点信息</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-4 rounded-[6px] border-[#e6eaf0] bg-white py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <CardHeader className="gap-1 px-4">
              <CardTitle className="text-[15px] text-[#171c26]">第3步 使用模型</CardTitle>
              <CardDescription className="text-xs leading-5 text-[#697386]">
                进行体验、评测、推理和增量训练。
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4">
              <div className="grid grid-cols-3 gap-2">
                {["体验", "评测", "推理"].map((item) => (
                  <div key={item} className="flex items-center gap-1.5 rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] px-2 py-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-[#155db8]" />
                    <span className="truncate text-[13px] text-[#334155]">{item}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-[6px] border border-[#e6eaf0] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/workbench/customization/modelrepo/upload">
            <Button className="h-8 rounded-[4px] bg-[#155db8] px-3 text-[13px] hover:bg-[#0f4f9f]">
              <Upload className="mr-1.5 size-3.5" />
              模型上传
            </Button>
          </Link>
          <span className="text-[13px] text-[#697386]">共 {models.length} 个模型</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8b95a6]" />
            <Input
              placeholder="请输入"
              className="h-8 rounded-[4px] border-[#dfe5ee] bg-white pl-8 text-[13px] shadow-none focus-visible:ring-[#155db8]/15"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff] hover:text-[#155db8]"
            onClick={() => void fetchModels()}
            disabled={isLoading}
          >
            <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filteredModels.length === 0 ? (
          <div className="col-span-full flex min-h-64 flex-col items-center justify-center rounded-[6px] border border-dashed border-[#d5dde8] bg-white py-16">
            <div className="mb-3 flex size-12 items-center justify-center rounded-[6px] bg-[#eef4ff] text-[#8b95a6]">
              <FileText className="size-6" />
            </div>
            <p className="text-[13px] text-[#697386]">
              {models.length === 0 ? "暂无模型数据" : "没有匹配的模型"}
            </p>
          </div>
        ) : (
          filteredModels.map((model) => (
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
