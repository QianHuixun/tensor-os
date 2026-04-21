"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Clock3,
  Database,
  FileText,
  RefreshCw,
  RotateCw,
  Sliders,
  TerminalSquare,
  Trash2,
  XCircle,
} from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card"
import { authClient } from "@/src/app/api/auth/[...all]/auth-client"
import { useFineTuningStore } from "@/src/lib/stores/finetuning/finetuning.store"
import type { FineTuningLog, FineTuningTask, FineTuningTaskStatus } from "@/src/lib/types/finetuning"

const TASK_STATUS_LABELS: Record<FineTuningTaskStatus, string> = {
  pending: "待提交",
  queued: "待运行",
  running: "运行中",
  succeeded: "已完成",
  failed: "失败",
  canceled: "已取消",
}

const PARAMETER_LABELS: Record<string, string> = {
  batch_size: "批次大小",
  learning_rate: "学习率",
  n_epochs: "训练轮数",
  eval_steps: "验证步数",
  lora_alpha: "LoRA Alpha",
  lora_dropout: "LoRA Dropout",
  lora_rank: "LoRA Rank",
  lr_scheduler_type: "学习率策略",
  max_length: "最大序列长度",
}

function formatDateTime(value?: string) {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

function formatRuntime(task: FineTuningTask) {
  if (!task.startedAt) return "-"
  const start = new Date(task.startedAt).getTime()
  const end = task.finishedAt ? new Date(task.finishedAt).getTime() : Date.now()
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "-"
  const totalSeconds = Math.floor((end - start) / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

function getStatusClass(status: FineTuningTaskStatus) {
  switch (status) {
    case "succeeded":
      return "border-[#b7ebc6] bg-[#edf9f0] text-[#2f9e44]"
    case "running":
      return "border-[#bfdbfe] bg-[#eef4ff] text-[#155db8]"
    case "failed":
      return "border-[#f3c9c3] bg-[#fff5f3] text-[#b42318]"
    case "queued":
    case "pending":
      return "border-[#f4d7a6] bg-[#fff7e8] text-[#b76e00]"
    case "canceled":
    default:
      return "border-[#dfe5ee] bg-[#f8fafc] text-[#697386]"
  }
}

function getLogLevelClass(level: FineTuningLog["level"]) {
  switch (level) {
    case "error":
      return "border-[#f3c9c3] bg-[#fff5f3] text-[#b42318]"
    case "warn":
      return "border-[#f4d7a6] bg-[#fff7e8] text-[#b76e00]"
    case "info":
    default:
      return "border-[#dfe5ee] bg-[#f8fafc] text-[#697386]"
  }
}

function isActiveTask(status: FineTuningTaskStatus) {
  return ["pending", "queued", "running"].includes(status)
}

export default function FineTuningTaskDetailPage() {
  const router = useRouter()
  const params = useParams()
  const taskId = params.taskId as string
  const { data: sessionData } = authClient.useSession()
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [isActing, setIsActing] = useState(false)

  const tasks = useFineTuningStore((state) => state.tasks)
  const selectedTask = useFineTuningStore((state) => state.selectedTask)
  const logs = useFineTuningStore((state) => state.logs)
  const isLoading = useFineTuningStore((state) => state.isLoading)
  const error = useFineTuningStore((state) => state.error)
  const fetchTask = useFineTuningStore((state) => state.fetchTask)
  const fetchLogs = useFineTuningStore((state) => state.fetchLogs)
  const cancelTask = useFineTuningStore((state) => state.cancelTask)
  const retryTask = useFineTuningStore((state) => state.retryTask)
  const deleteTask = useFineTuningStore((state) => state.deleteTask)

  const task = useMemo(() => {
    if (selectedTask?.id === taskId) {
      return selectedTask
    }
    return tasks.find((item) => item.id === taskId) ?? null
  }, [selectedTask, taskId, tasks])

  const isOwner = sessionData?.user?.id === task?.createdBy

  useEffect(() => {
    let alive = true

    async function load() {
      setIsBootstrapping(true)
      try {
        const loadedTask = await fetchTask(taskId)
        if (loadedTask) {
          await fetchLogs(taskId)
        }
      } catch {
        return
      } finally {
        if (alive) {
          setIsBootstrapping(false)
        }
      }
    }

    void load()

    return () => {
      alive = false
    }
  }, [fetchLogs, fetchTask, taskId])

  useEffect(() => {
    if (!task || !isActiveTask(task.status)) {
      return
    }

    const timer = window.setInterval(() => {
      void fetchTask(taskId)
      void fetchLogs(taskId)
    }, 3000)

    return () => window.clearInterval(timer)
  }, [fetchLogs, fetchTask, task, taskId])

  async function handleRefresh() {
    try {
      await fetchTask(taskId)
      await fetchLogs(taskId)
    } catch {
      return
    }
  }

  async function handleCancel() {
    if (!task || !confirm(`确定要取消任务「${task.name}」吗？`)) {
      return
    }

    try {
      setIsActing(true)
      await cancelTask(task.id)
      await handleRefresh()
    } catch {
      return
    } finally {
      setIsActing(false)
    }
  }

  async function handleRetry() {
    if (!task || !confirm(`确定要重试任务「${task.name}」吗？`)) {
      return
    }

    try {
      setIsActing(true)
      await retryTask(task.id)
      await handleRefresh()
    } catch {
      return
    } finally {
      setIsActing(false)
    }
  }

  async function handleDelete() {
    if (!task || !confirm(`确定要删除任务「${task.name}」吗？此操作不可恢复。`)) {
      return
    }

    try {
      setIsActing(true)
      await deleteTask(task.id)
      router.push("/workbench/customization/finetuning")
    } catch {
      setIsActing(false)
    }
  }

  if (isBootstrapping && !task) {
    return (
      <div className="console-page flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-3 size-5 animate-spin text-[#155db8]" />
          <p className="text-[13px] text-[#697386]">加载调优任务详情中...</p>
        </div>
      </div>
    )
  }

  if (!task && !isLoading) {
    return (
      <div className="console-page">
        <div className="console-shell-wide space-y-5">
          <div className="console-header">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon-sm" onClick={() => router.back()} aria-label="返回">
                <ArrowLeft className="size-4" />
              </Button>
              <div className="console-icon">
                <Sliders className="size-4" />
              </div>
              <div>
                <h1 className="console-title">调优任务不存在</h1>
                <p className="console-description">该任务可能已被删除，或当前账号无权访问。</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const parameterEntries = Object.entries(task?.parameters ?? {})

  return (
    <div className="console-page">
      <div className="console-shell-wide space-y-5">
        <div className="console-header">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-3">
              <div className="console-title-row">
                <Button variant="ghost" size="icon-sm" onClick={() => router.back()} aria-label="返回">
                  <ArrowLeft className="size-4" />
                </Button>
                <div className="console-icon">
                  <Sliders className="size-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="console-title">{task?.name}</h1>
                    <span className={`rounded-full border px-2.5 py-1 text-[12px] font-medium ${getStatusClass(task!.status)}`}>
                      {TASK_STATUS_LABELS[task!.status]}
                    </span>
                  </div>
                  <p className="console-description">任务 ID: {task?.id}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#697386]">
                <span>基础模型: {task?.baseModelSnapshot.name}</span>
                <span>·</span>
                <span>运行时长: {task ? formatRuntime(task) : "-"}</span>
                <span>·</span>
                <span>创建时间: {formatDateTime(task?.createdAt)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {task?.artifactModelId && (
                <Button variant="outline" asChild>
                  <Link href={`/workbench/customization/modelrepo/${task.artifactModelId}`}>查看模型产物</Link>
                </Button>
              )}
              <Button variant="outline" onClick={() => void handleRefresh()} disabled={isLoading || isActing}>
                <RefreshCw className={`mr-1.5 size-3.5 ${isLoading ? "animate-spin" : ""}`} />
                刷新
              </Button>
              {isOwner && task && isActiveTask(task.status) && (
                <Button variant="outline" onClick={() => void handleCancel()} disabled={isActing}>
                  <XCircle className="mr-1.5 size-3.5" />
                  取消任务
                </Button>
              )}
              {isOwner && task && ["failed", "canceled"].includes(task.status) && (
                <Button onClick={() => void handleRetry()} disabled={isActing}>
                  <RotateCw className="mr-1.5 size-3.5" />
                  重试任务
                </Button>
              )}
              {isOwner && task && !isActiveTask(task.status) && (
                <Button variant="outline" onClick={() => void handleDelete()} disabled={isActing}>
                  <Trash2 className="mr-1.5 size-3.5" />
                  删除任务
                </Button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-[6px] border border-[#f3c9c3] bg-[#fff5f3] px-4 py-3 text-[13px] text-[#b42318]">
            {error}
          </div>
        )}

        {task?.errorMessage && (
          <div className="rounded-[6px] border border-[#f3c9c3] bg-[#fff5f3] px-4 py-3 text-[13px] text-[#b42318]">
            失败原因: {task.errorMessage}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="py-4">
            <CardHeader className="pb-2">
              <CardDescription>任务状态</CardDescription>
              <CardTitle className="text-[22px]">{TASK_STATUS_LABELS[task!.status]}</CardTitle>
            </CardHeader>
            <CardContent className="text-[13px] text-[#697386]">
              runner: {task!.runnerType}
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardHeader className="pb-2">
              <CardDescription>训练进度</CardDescription>
              <CardTitle className="text-[22px]">{task!.progress}%</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-2 overflow-hidden rounded-full bg-[#e6eaf0]">
                <div className="h-full rounded-full bg-[#155db8]" style={{ width: `${task!.progress}%` }} />
              </div>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardHeader className="pb-2">
              <CardDescription>基础模型</CardDescription>
              <CardTitle className="text-[18px]">{task!.baseModelSnapshot.name}</CardTitle>
            </CardHeader>
            <CardContent className="text-[13px] text-[#697386]">{task!.baseModelId}</CardContent>
          </Card>
          <Card className="py-4">
            <CardHeader className="pb-2">
              <CardDescription>产物模型</CardDescription>
              <CardTitle className="text-[18px]">{task!.outputModelName}</CardTitle>
            </CardHeader>
            <CardContent className="text-[13px] text-[#697386]">
              {task!.artifactModelId ? "已登记到模型仓库" : "等待训练完成后生成"}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          <div className="space-y-5">
            <Card className="gap-0 py-4">
              <CardHeader>
                <CardTitle className="text-lg">任务概览</CardTitle>
                <CardDescription className="text-xs">查看任务配置、数据集快照和基础执行信息。</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">训练方法</div>
                  <div className="text-[13px] font-medium text-[#171c26]">
                    {task!.trainingMethod === "efficient" ? "高效训练" : "全参训练"}
                  </div>
                </div>
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">验证集配置</div>
                  <div className="text-[13px] font-medium text-[#171c26]">
                    {task!.validationSetType === "auto"
                      ? `自动切分 ${task!.validationSplitPercent ?? 10}%`
                      : `手动选择 ${(task!.validationDatasets ?? []).length} 个版本`}
                  </div>
                </div>
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">创建人</div>
                  <div className="text-[13px] font-medium text-[#171c26]">{task!.createdByName ?? task!.createdBy}</div>
                </div>
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">Runner Job ID</div>
                  <div className="text-[13px] font-medium text-[#171c26]">{task!.runnerJobId ?? "-"}</div>
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 py-4">
              <CardHeader>
                <CardTitle className="text-lg">数据快照</CardTitle>
                <CardDescription className="text-xs">训练集和验证集会在创建时固化，避免后续资产变化影响复现。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <section>
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#171c26]">
                    <Database className="size-4 text-[#155db8]" />
                    训练集
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {task!.trainingDatasets.map((dataset) => (
                      <span
                        key={`${dataset.datasetId}-${dataset.version}`}
                        className="rounded-full border border-[#bfdbfe] bg-[#eef4ff] px-3 py-1 text-[12px] text-[#155db8]"
                      >
                        {dataset.datasetName} ({dataset.version})
                      </span>
                    ))}
                  </div>
                </section>

                <section>
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#171c26]">
                    <Database className="size-4 text-[#155db8]" />
                    验证集
                  </div>
                  {task!.validationSetType === "auto" ? (
                    <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4 text-[13px] text-[#4f5b6f]">
                      从训练集中自动切分 {task!.validationSplitPercent ?? 10}% 作为验证集。
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(task!.validationDatasets ?? []).map((dataset) => (
                        <span
                          key={`${dataset.datasetId}-${dataset.version}`}
                          className="rounded-full border border-[#dfe5ee] bg-white px-3 py-1 text-[12px] text-[#4f5b6f]"
                        >
                          {dataset.datasetName} ({dataset.version})
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              </CardContent>
            </Card>

            <Card className="gap-0 py-4">
              <CardHeader>
                <CardTitle className="text-lg">训练参数</CardTitle>
                <CardDescription className="text-xs">以下为提交任务时保存的训练参数快照。</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-hidden rounded-[6px] border border-[#e6eaf0]">
                  <table className="w-full">
                    <thead className="border-b border-[#e6eaf0] bg-[#f8fafc]">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">参数</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">值</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf1f6]">
                      {parameterEntries.map(([key, value]) => (
                        <tr key={key}>
                          <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">{PARAMETER_LABELS[key] ?? key}</td>
                          <td className="px-4 py-3 font-mono text-[13px] text-[#171c26]">{String(value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-5">
            <Card className="gap-0 py-4">
              <CardHeader>
                <CardTitle className="text-lg">状态时间</CardTitle>
                <CardDescription className="text-xs">任务生命周期的关键时间点。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px] text-[#4f5b6f]">
                <div className="flex items-start gap-3 rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <Clock3 className="mt-0.5 size-4 text-[#155db8]" />
                  <div>
                    <div className="font-medium text-[#171c26]">创建时间</div>
                    <div className="mt-1 text-xs text-[#697386]">{formatDateTime(task!.createdAt)}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <Clock3 className="mt-0.5 size-4 text-[#155db8]" />
                  <div>
                    <div className="font-medium text-[#171c26]">开始时间</div>
                    <div className="mt-1 text-xs text-[#697386]">{formatDateTime(task!.startedAt)}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <Clock3 className="mt-0.5 size-4 text-[#155db8]" />
                  <div>
                    <div className="font-medium text-[#171c26]">结束时间</div>
                    <div className="mt-1 text-xs text-[#697386]">{formatDateTime(task!.finishedAt)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 py-4">
              <CardHeader>
                <CardTitle className="text-lg">基础模型快照</CardTitle>
                <CardDescription className="text-xs">记录任务提交时使用的基础模型元数据。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px] text-[#4f5b6f]">
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">模型名称</div>
                  <div className="font-medium text-[#171c26]">{task!.baseModelSnapshot.name}</div>
                </div>
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">文件名</div>
                  <div className="font-medium text-[#171c26]">{task!.baseModelSnapshot.fileName}</div>
                </div>
                <div className="rounded-[6px] border border-[#e6eaf0] bg-[#fbfcfe] p-4">
                  <div className="mb-1 text-xs text-[#8b95a6]">来源</div>
                  <div className="font-medium text-[#171c26]">{task!.baseModelSnapshot.source}</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="gap-0 py-4">
          <CardHeader>
            <CardTitle className="text-lg">训练日志</CardTitle>
            <CardDescription className="text-xs">mock runner 在状态流转时会持续追加日志记录。</CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-[#dfe5ee] py-10 text-center">
                <TerminalSquare className="mb-3 size-8 text-[#8b95a6]" />
                <p className="text-[13px] text-[#697386]">当前还没有训练日志。</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-[6px] border border-[#e6eaf0] bg-white p-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase ${getLogLevelClass(log.level)}`}>
                        {log.level}
                      </span>
                      <span className="text-xs text-[#8b95a6]">{formatDateTime(log.createdAt)}</span>
                    </div>
                    <div className="text-[13px] text-[#171c26]">{log.message}</div>
                    {log.payload && (
                      <pre className="mt-3 overflow-x-auto rounded-[6px] bg-[#0f172a] p-3 text-xs text-[#dbeafe]">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => router.push("/workbench/customization/finetuning")}>
            <FileText className="mr-1.5 size-3.5" />
            返回任务列表
          </Button>
        </div>
      </div>
    </div>
  )
}
