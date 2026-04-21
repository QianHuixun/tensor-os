"use client"

import { useState } from "react"
import Link from "next/link"
import {
    Plus,
    Search,
    RefreshCw,
    MoreVertical,
    ChevronUp,
    ChevronDown,
    Lightbulb,
    Settings,
    CheckCircle2,
    FileText,
    Zap,
} from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card"

import type { FineTuningTask } from "@/src/lib/types/finetuning"


export default function FineTuningPage() {
    const [showTutorial, setShowTutorial] = useState(true)
    const [filterTab, setFilterTab] = useState<"all" | "myCreated">("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [dataTab, setDataTab] = useState<"labeled" | "unlabeled">("labeled")

    // 示例数据
    const tasks: FineTuningTask[] = []

    // 过滤任务
    const filteredTasks = tasks.filter((task) => {
        if (filterTab === "myCreated" && task.name !== "test") {
            return false
        }
        if (searchQuery && !task.name.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false
        }
        return true
    })

    const getStatusColor = (status: string) => {
        switch (status) {
            case "已完成":
                return "bg-chart-2"
            case "运行中":
                return "bg-primary"
            case "失败":
                return "bg-destructive"
            case "待运行":
                return "bg-chart-4"
            default:
                return "bg-muted-foreground"
        }
    }

    return (
        <div className="space-y-6 p-6">
            {/* 标题和描述 */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <h1 className="text-3xl font-bold">模型调优</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        {showTutorial ? (
                            <button
                                onClick={() => setShowTutorial(false)}
                                className="text-sm text-primary hover:underline flex items-center gap-1"
                            >
                                <ChevronUp className="h-4 w-4" />
                                收起教程
                            </button>
                        ) : null}
                    </div>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                    支持多种训练方式,您可以基于基础模型,上传合适的数据集进行模型训练,实现理想模型效果
                </p>
            </div>

            {/* 三步教程 */}
            {showTutorial && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">第1步 数据准备</CardTitle>
                            <CardDescription className="text-xs">
                                可上传训练集,或从TOS和数据集集中导入数据,参照模型调优数据集格式说明
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="border rounded-lg p-4 bg-muted/30">
                                <div className="text-sm font-medium mb-3">数据集</div>
                                <div className="flex items-center gap-1 border-b mb-3">
                                    <button
                                        onClick={() => setDataTab("labeled")}
                                        className={`px-3 py-1 text-xs ${
                                            dataTab === "labeled"
                                                ? "border-b-2 border-primary text-primary font-medium"
                                                : "text-muted-foreground"
                                        }`}
                                    >
                                        已标注数据
                                    </button>
                                    <button
                                        onClick={() => setDataTab("unlabeled")}
                                        className={`px-3 py-1 text-xs ${
                                            dataTab === "unlabeled"
                                                ? "border-b-2 border-primary text-primary font-medium"
                                                : "text-muted-foreground"
                                        }`}
                                    >
                                        未标注数据
                                    </button>
                                </div>
                                <div className="text-xs font-mono bg-white p-2 rounded border text-foreground/80">
                                    {`jsonl ("messages": [{"role": "user", "con...`}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">第2步 创建调优任务</CardTitle>
                            <CardDescription className="text-xs">
                                创建精调任务,选择基础模型,平台提供SFT等多种调优方法
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="border rounded-lg p-4 bg-muted/30">
                                <div className="text-sm font-medium mb-3">创建任务</div>
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 border rounded p-3 bg-white">
                                        <div className="flex items-center gap-2">
                                            <Zap className="h-4 w-4 text-primary" />
                                            <span className="text-sm">SFT精调训练</span>
                                        </div>
                                    </div>
                                    <button className="h-10 w-10 border rounded flex items-center justify-center text-muted-foreground/80 hover:text-muted-foreground">
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">第3步 自动导出模型</CardTitle>
                            <CardDescription className="text-xs">
                                训练完成后,最后一个模型将自动导出至模型仓库,其他模型支持手动导出
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="border rounded-lg p-4 bg-muted/30">
                                <div className="text-sm font-medium mb-3">模型仓库</div>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 p-2 bg-white rounded border">
                                        <CheckCircle2 className="h-4 w-4 text-chart-2" />
                                        <span className="text-sm">调优完成</span>
                                    </div>
                                    <div className="flex items-center gap-2 p-2 bg-white rounded border">
                                        <FileText className="h-4 w-4 text-primary" />
                                        <span className="text-sm">最后一个模型</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* 操作栏 */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    {/* 创建精调任务按钮 */}
                    <Link href="/workbench/customization/finetuning/create-tunwork">
                        <Button className="bg-primary hover:bg-primary/90">
                            <Plus className="h-4 w-4 mr-2" />
                            创建调优任务
                        </Button>
                    </Link>
                    {/* 批量管理按钮 */}
                    <Button variant="outline">
                        批量管理
                    </Button>
                </div>

                {/* 搜索和筛选 */}
                <div className="flex items-center gap-2">         
                    {/* 搜索输入框 */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/80" />
                        <Input
                            placeholder="请输入"
                            className="pl-9 w-64"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                            }}
                        />
                    </div>
                    {/* 刷新按钮 */}
                    <Button variant="ghost" size="icon" className="rounded-full">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* 数据表格 */}
            <div className="border rounded-lg bg-white overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-muted/30 border-b">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    状态/任务 
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    描述
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    模型产物
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    基础模型
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    训练方法 
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    标签 
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    创建时间/运行时长 
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    创建人
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-foreground/80">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {filteredTasks.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-20 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="text-6xl mb-4">📄</div>
                                            <p className="text-muted-foreground">暂无数据</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredTasks.map((task) => (
                                    <tr key={task.id} className="hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div
                                                        className={`h-2 w-2 rounded-full ${getStatusColor(
                                                            task.status
                                                        )}`}
                                                    />
                                                    <span className="text-sm font-medium text-foreground">
                                                        {task.status}
                                                    </span>
                                                </div>
                                                <div className="text-sm text-foreground">{task.name}</div>
                                                <div className="text-xs text-muted-foreground mt-1">{task.id}</div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-foreground/80">
                                            {task.description}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-foreground/80">
                                            {task.modelProduct}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-foreground/80">
                                            {task.baseModel}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-foreground/80">
                                            {task.trainingMethod}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1">
                                                {task.tags?.map((tag, index) => (
                                                    <span
                                                        key={index}
                                                        className="px-2 py-0.5 text-xs bg-muted text-foreground/80 rounded"
                                                    >
                                                        {tag}
                                                    </span>
                                                )) || <span className="text-xs text-muted-foreground/80">-</span>}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-sm text-foreground/80">{task.createTime}</div>
                                            <div className="text-xs text-muted-foreground">{task.runtime}</div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-foreground/80">
                                            {task.creator}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
