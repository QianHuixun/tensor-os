"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
    Plus,
    Search,
    RefreshCw,
    ChevronUp,
    ChevronDown,
    CheckCircle2,
    FileText,
    Zap,
    Sliders,
} from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card"

import { authClient } from "@/src/app/api/auth/[...all]/auth-client"
import { useFineTuningStore } from "@/src/lib/stores/finetuning/finetuning.store"
import type { FineTuningTask, FineTuningTaskStatus } from "@/src/lib/types/finetuning"


export default function FineTuningPage() {
    const router = useRouter()
    const { data: sessionData } = authClient.useSession()
    const [showTutorial, setShowTutorial] = useState(true)
    const [filterTab, setFilterTab] = useState<"all" | "myCreated">("all")
    const [statusFilter, setStatusFilter] = useState<"all" | FineTuningTaskStatus>("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [dataTab, setDataTab] = useState<"labeled" | "unlabeled">("labeled")
    const [currentTimestamp, setCurrentTimestamp] = useState(() => Date.now())

    const tasks = useFineTuningStore((state) => state.tasks)
    const isLoading = useFineTuningStore((state) => state.isLoading)
    const error = useFineTuningStore((state) => state.error)
    const fetchTasks = useFineTuningStore((state) => state.fetchTasks)
    const cancelTask = useFineTuningStore((state) => state.cancelTask)
    const retryTask = useFineTuningStore((state) => state.retryTask)
    const deleteTask = useFineTuningStore((state) => state.deleteTask)

    useEffect(() => {
        void fetchTasks()
    }, [fetchTasks])

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTimestamp(Date.now())
        }, 1000)

        return () => window.clearInterval(timer)
    }, [])

    useEffect(() => {
        if (!tasks.some((task) => ["pending", "queued", "running"].includes(task.status))) {
            return
        }

        const timer = window.setInterval(() => {
            void fetchTasks()
        }, 3000)

        return () => window.clearInterval(timer)
    }, [fetchTasks, tasks])

    const statusOptions: Array<{ key: "all" | FineTuningTaskStatus; label: string }> = [
        { key: "all", label: "全部状态" },
        { key: "queued", label: "待运行" },
        { key: "running", label: "运行中" },
        { key: "succeeded", label: "已完成" },
        { key: "failed", label: "失败" },
        { key: "canceled", label: "已取消" },
    ]

    const filteredTasks = tasks.filter((task) => {
        if (filterTab === "myCreated") {
            if (!sessionData?.user?.id || task.createdBy !== sessionData.user.id) {
                return false
            }
        }

        if (statusFilter !== "all" && task.status !== statusFilter) {
            return false
        }

        const keyword = searchQuery.trim().toLowerCase()
        if (!keyword) {
            return true
        }

        const baseModelName = task.baseModelSnapshot?.name ?? ""
        const datasetNames = task.trainingDatasets.map((dataset) => dataset.datasetName).join(",")
        return [
            task.id,
            task.name,
            task.outputModelName,
            baseModelName,
            datasetNames,
        ].some((value) => value.toLowerCase().includes(keyword))
    })

    const getStatusLabel = (status: FineTuningTaskStatus) => {
        switch (status) {
            case "pending":
                return "待提交"
            case "queued":
                return "待运行"
            case "running":
                return "运行中"
            case "succeeded":
                return "已完成"
            case "failed":
                return "失败"
            case "canceled":
                return "已取消"
            default:
                return status
        }
    }

    const getStatusColor = (status: FineTuningTaskStatus) => {
        switch (status) {
            case "succeeded":
                return "bg-[#2f9e44]"
            case "running":
                return "bg-[#155db8]"
            case "failed":
                return "bg-[#b42318]"
            case "queued":
            case "pending":
                return "bg-[#d97706]"
            case "canceled":
                return "bg-[#8b95a6]"
            default:
                return "bg-[#8b95a6]"
        }
    }

    const formatDateTime = (value?: string) => {
        if (!value) return "-"
        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return value
        return date.toLocaleString("zh-CN", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    const getRuntime = (task: FineTuningTask) => {
        if (!task.startedAt) return "-"
        const start = new Date(task.startedAt).getTime()
        const end = task.finishedAt
            ? new Date(task.finishedAt).getTime()
            : currentTimestamp || start
        if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "-"
        const seconds = Math.floor((end - start) / 1000)
        if (seconds < 60) return `${seconds}s`
        const minutes = Math.floor(seconds / 60)
        return `${minutes}m ${seconds % 60}s`
    }

    const handleCancel = async (task: FineTuningTask) => {
        if (!confirm(`确定要取消任务「${task.name}」吗？`)) {
            return
        }
        try {
            await cancelTask(task.id)
            await fetchTasks()
        } catch {
            return
        }
    }

    const handleDelete = async (task: FineTuningTask) => {
        if (!confirm(`确定要删除任务「${task.name}」吗？此操作不可恢复。`)) {
            return
        }
        try {
            await deleteTask(task.id)
            await fetchTasks()
        } catch {
            return
        }
    }

    const handleRetry = async (task: FineTuningTask) => {
        if (!confirm(`确定要重试任务「${task.name}」吗？`)) {
            return
        }

        try {
            await retryTask(task.id)
            await fetchTasks()
        } catch {
            return
        }
    }

    return (
        <div className="console-page space-y-5">
            {/* 标题和描述 */}
            <div className="border-b border-[#e6eaf0] pb-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-8 items-center justify-center rounded-[6px] border border-[#dbe7f6] bg-[#eef4ff] text-[#155db8]">
                                <Sliders className="size-4" />
                            </div>
                            <h1 className="text-[22px] font-semibold text-[#171c26]">模型调优</h1>
                        </div>
                        <p className="max-w-3xl text-[13px] leading-6 text-[#697386]">
                            基于基础模型和训练数据创建调优任务，追踪训练状态并导出模型产物。
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {showTutorial ? (
                            <button
                                onClick={() => setShowTutorial(false)}
                                className="flex h-8 items-center gap-1 rounded-[4px] px-2 text-[13px] font-medium text-[#155db8] hover:bg-[#eef4ff]"
                            >
                                <ChevronUp className="size-3.5" />
                                收起教程
                            </button>
                        ) : (
                            <button
                                onClick={() => setShowTutorial(true)}
                                className="flex h-8 items-center gap-1 rounded-[4px] px-2 text-[13px] font-medium text-[#155db8] hover:bg-[#eef4ff]"
                            >
                                <ChevronDown className="size-3.5" />
                                展开教程
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 三步教程 */}
            {showTutorial && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <Card className="gap-4 rounded-[6px] border-[#e6eaf0] bg-white py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                        <CardHeader className="gap-1 px-4">
                            <CardTitle className="text-[15px] text-[#171c26]">第1步 数据准备</CardTitle>
                            <CardDescription className="text-xs leading-5 text-[#697386]">
                                上传训练集，或从数据集中导入数据。
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-3">
                                <div className="mb-3 text-[13px] font-medium text-[#334155]">数据集</div>
                                <div className="mb-3 flex items-center gap-1 border-b border-[#e6eaf0]">
                                    <button
                                        onClick={() => setDataTab("labeled")}
                                        className={`px-3 py-1.5 text-xs ${
                                            dataTab === "labeled"
                                                ? "border-b-2 border-[#155db8] font-medium text-[#155db8]"
                                                : "text-[#697386]"
                                        }`}
                                    >
                                        已标注数据
                                    </button>
                                    <button
                                        onClick={() => setDataTab("unlabeled")}
                                        className={`px-3 py-1.5 text-xs ${
                                            dataTab === "unlabeled"
                                                ? "border-b-2 border-[#155db8] font-medium text-[#155db8]"
                                                : "text-[#697386]"
                                        }`}
                                    >
                                        未标注数据
                                    </button>
                                </div>
                                <div className="rounded-[4px] border border-[#e6eaf0] bg-white p-2 font-mono text-xs text-[#4f5b6f]">
                                    {`jsonl ("messages": [{"role": "user", "con...`}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="gap-4 rounded-[6px] border-[#e6eaf0] bg-white py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                        <CardHeader className="gap-1 px-4">
                            <CardTitle className="text-[15px] text-[#171c26]">第2步 创建调优任务</CardTitle>
                            <CardDescription className="text-xs leading-5 text-[#697386]">
                                选择基础模型和调优方法，提交训练任务。
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-3">
                                <div className="mb-3 text-[13px] font-medium text-[#334155]">创建任务</div>
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 rounded-[4px] border border-[#e6eaf0] bg-white p-3">
                                        <div className="flex items-center gap-2">
                                            <Zap className="size-3.5 text-[#155db8]" />
                                            <span className="text-[13px] text-[#334155]">SFT精调训练</span>
                                        </div>
                                    </div>
                                    <button className="flex size-10 items-center justify-center rounded-[4px] border border-[#dfe5ee] bg-white text-[#697386] hover:bg-[#eef4ff] hover:text-[#155db8]">
                                        <Plus className="size-4" />
                                    </button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="gap-4 rounded-[6px] border-[#e6eaf0] bg-white py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                        <CardHeader className="gap-1 px-4">
                            <CardTitle className="text-[15px] text-[#171c26]">第3步 导出模型</CardTitle>
                            <CardDescription className="text-xs leading-5 text-[#697386]">
                                训练完成后导出模型，进入模型仓库管理。
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-3">
                                <div className="mb-3 text-[13px] font-medium text-[#334155]">模型仓库</div>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 rounded-[4px] border border-[#e6eaf0] bg-white p-2">
                                        <CheckCircle2 className="size-3.5 text-[#2f9e44]" />
                                        <span className="text-[13px] text-[#334155]">调优完成</span>
                                    </div>
                                    <div className="flex items-center gap-2 rounded-[4px] border border-[#e6eaf0] bg-white p-2">
                                        <FileText className="size-3.5 text-[#155db8]" />
                                        <span className="text-[13px] text-[#334155]">最后一个模型</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* 操作栏 */}
            <div className="flex flex-col gap-3 rounded-[6px] border border-[#e6eaf0] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                    {/* 创建精调任务按钮 */}
                    <Link href="/workbench/customization/finetuning/create-tunwork">
                        <Button className="h-8 rounded-[4px] bg-[#155db8] px-3 text-[13px] hover:bg-[#0f4f9f]">
                            <Plus className="mr-1.5 size-3.5" />
                            创建调优任务
                        </Button>
                    </Link>
                    <span className="text-[13px] text-[#697386]">共 {tasks.length} 个任务</span>
                    <div className="flex items-center rounded-[4px] border border-[#dfe5ee] bg-[#fbfcfe] p-0.5">
                        <button
                            type="button"
                            onClick={() => setFilterTab("all")}
                            className={`h-7 rounded-[4px] px-3 text-[13px] ${
                                filterTab === "all"
                                    ? "bg-white text-[#155db8] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                                    : "text-[#697386] hover:text-[#155db8]"
                            }`}
                        >
                            全部
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterTab("myCreated")}
                            className={`h-7 rounded-[4px] px-3 text-[13px] ${
                                filterTab === "myCreated"
                                    ? "bg-white text-[#155db8] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                                    : "text-[#697386] hover:text-[#155db8]"
                            }`}
                        >
                            我创建的
                        </button>
                    </div>
                </div>

                {/* 搜索和筛选 */}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        {statusOptions.map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => setStatusFilter(option.key)}
                                className={`h-8 rounded-full border px-3 text-[12px] transition ${
                                    statusFilter === option.key
                                        ? "border-[#8bb8f4] bg-[#eef4ff] text-[#155db8]"
                                        : "border-[#dfe5ee] bg-white text-[#697386] hover:border-[#8bb8f4] hover:text-[#155db8]"
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8b95a6]" />
                        <Input
                            placeholder="请输入"
                            className="h-8 rounded-[4px] border-[#dfe5ee] bg-white pl-8 text-[13px] shadow-none focus-visible:ring-[#155db8]/15"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                            }}
                        />
                    </div>
                    {/* 刷新按钮 */}
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff] hover:text-[#155db8]"
                        onClick={() => void fetchTasks()}
                        disabled={isLoading}
                    >
                        <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
                    </Button>
                </div>
            </div>

            {error && (
                <div className="rounded-[6px] border border-[#f3c9c3] bg-[#fff5f3] px-4 py-3 text-[13px] text-[#b42318]">
                    {error}
                </div>
            )}

            {/* 数据表格 */}
            <div className="overflow-hidden rounded-[6px] border border-[#e6eaf0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b border-[#e6eaf0] bg-[#f8fafc]">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    状态/任务 
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    训练进度
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    模型产物
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    基础模型
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    训练方法 
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    训练集
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    创建时间/运行时长 
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    创建人
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#edf1f6]">
                            {filteredTasks.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-20 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="mb-3 flex size-12 items-center justify-center rounded-[6px] bg-[#eef4ff] text-[#8b95a6]">
                                                <FileText className="size-6" />
                                            </div>
                                            <p className="text-[13px] text-[#697386]">暂无数据</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredTasks.map((task) => (
                                    <tr key={task.id} className="transition-colors hover:bg-[#f8fbff]">
                                        <td className="px-4 py-3">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div
                                                        className={`h-2 w-2 rounded-full ${getStatusColor(
                                                            task.status
                                                        )}`}
                                                    />
                                                    <span className="text-[13px] font-medium text-[#171c26]">
                                                        {getStatusLabel(task.status)}
                                                    </span>
                                                </div>
                                                <div className="text-[13px] text-[#171c26]">{task.name}</div>
                                                <div className="mt-1 text-xs text-[#8b95a6]">{task.id}</div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex min-w-32 items-center gap-2">
                                                <div className="h-2 w-24 overflow-hidden rounded-full bg-[#e6eaf0]">
                                                    <div
                                                        className="h-full rounded-full bg-[#155db8]"
                                                        style={{ width: `${task.progress}%` }}
                                                    />
                                                </div>
                                                <span className="text-xs text-[#4f5b6f]">{task.progress}%</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {task.artifactModelId ? (
                                                <button
                                                    type="button"
                                                    className="text-[#155db8] hover:underline"
                                                    onClick={() => router.push(`/workbench/customization/modelrepo/${task.artifactModelId}`)}
                                                >
                                                    {task.outputModelName}
                                                </button>
                                            ) : (
                                                task.outputModelName
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {task.baseModelSnapshot.name}
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {task.trainingMethod === "efficient" ? "高效训练" : "全参训练"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1">
                                                {task.trainingDatasets.map((dataset) => (
                                                    <span
                                                        key={`${dataset.datasetId}-${dataset.version}`}
                                                        className="rounded-[4px] bg-[#eef4ff] px-2 py-0.5 text-xs text-[#155db8]"
                                                    >
                                                        {dataset.datasetName}({dataset.version})
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-[13px] text-[#4f5b6f]">{formatDateTime(task.createdAt)}</div>
                                            <div className="text-xs text-[#8b95a6]">{getRuntime(task)}</div>
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {task.createdByName ?? task.createdBy}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 rounded-[4px] px-2 text-[#155db8]"
                                                    onClick={() => router.push(`/workbench/customization/finetuning/${task.id}`)}
                                                >
                                                    详情
                                                </Button>
                                                {sessionData?.user?.id === task.createdBy &&
                                                    ["pending", "queued", "running"].includes(task.status) && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 rounded-[4px] px-2 text-[#b42318]"
                                                        onClick={() => void handleCancel(task)}
                                                    >
                                                        取消
                                                    </Button>
                                                )}
                                                {sessionData?.user?.id === task.createdBy &&
                                                    ["failed", "canceled"].includes(task.status) && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 rounded-[4px] px-2 text-[#155db8]"
                                                        onClick={() => void handleRetry(task)}
                                                    >
                                                        重试
                                                    </Button>
                                                )}
                                                {sessionData?.user?.id === task.createdBy &&
                                                    !["pending", "queued", "running"].includes(task.status) && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 rounded-[4px] px-2 text-[#697386]"
                                                        onClick={() => void handleDelete(task)}
                                                    >
                                                        删除
                                                    </Button>
                                                )}
                                            </div>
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
