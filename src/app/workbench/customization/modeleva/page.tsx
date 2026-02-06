"use client"

import { useState } from "react"
import { Plus, Search, RefreshCw, MoreVertical, ChevronUp, ChevronDown } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { EvaluationTask } from "@/src/lib/types"

export default function ModelEvaluationPage() {
    const [filterTab, setFilterTab] = useState<"all" | "myCreated">("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [sortBy, setSortBy] = useState<"createTime" | null>(null)
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
    const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set())

    // 示例数据
    const tasks: EvaluationTask[] = []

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

    // 排序
    const sortedTasks = [...filteredTasks].sort((a, b) => {
        if (sortBy === "createTime") {
            return sortOrder === "asc"
                ? a.createTime.localeCompare(b.createTime)
                : b.createTime.localeCompare(a.createTime)
        }
        return 0
    })

    const getStatusColor = (status: string) => {
        switch (status) {
            case "已完成":
                return "bg-green-500"
            case "运行中":
                return "bg-blue-500"
            case "失败":
                return "bg-red-500"
            case "待运行":
                return "bg-yellow-500"
            default:
                return "bg-gray-500"
        }
    }

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedTasks(new Set(sortedTasks.map((task) => task.id)))
        } else {
            setSelectedTasks(new Set())
        }
    }

    const handleSelectTask = (taskId: string, checked: boolean) => {
        const newSelected = new Set(selectedTasks)
        if (checked) {
            newSelected.add(taskId)
        } else {
            newSelected.delete(taskId)
        }
        setSelectedTasks(newSelected)
    }

    const handleSort = (field: "createTime") => {
        if (sortBy === field) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc")
        } else {
            setSortBy(field)
            setSortOrder("desc")
        }
    }

    return (
        <div className="space-y-6 p-6">
            {/* 标题和描述 */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <h1 className="text-3xl font-bold">评测任务</h1>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                    通过评测,您可以对精调后的模型进行准确的效果评估,系统化地感知模型的表现情况,评估模型的性能和精度
                </p>
            </div>
            {/* 操作栏 */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    {/* 创建评测任务按钮 */}
                    <Button className="bg-blue-600 hover:bg-blue-700">
                        <Plus className="h-4 w-4 mr-2" />
                        创建评测任务
                    </Button>
               
                </div>

                {/* 搜索和筛选 */}
                <div className="flex items-center gap-2">
                    {/* 搜索输入框 */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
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
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="px-4 py-3 text-left">
                                    <input
                                        type="checkbox"
                                        checked={selectedTasks.size === sortedTasks.length && sortedTasks.length > 0}
                                        onChange={(e) => handleSelectAll(e.target.checked)}
                                        className="rounded border-gray-300"
                                    />
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    任务名称/ID
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    描述
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    状态 <ChevronDown className="inline h-3 w-3 ml-1" />
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    模型服务
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    推理方式
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    评测进度
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    <button
                                        onClick={() => handleSort("createTime")}
                                        className="flex items-center gap-1 hover:text-gray-900"
                                    >
                                        创建时间
                                        {sortBy === "createTime" ? (
                                            sortOrder === "asc" ? (
                                                <ChevronUp className="h-3 w-3" />
                                            ) : (
                                                <ChevronDown className="h-3 w-3" />
                                            )
                                        ) : (
                                            <ChevronUp className="h-3 w-3 text-gray-300" />
                                        )}
                                    </button>
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {sortedTasks.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-20 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="text-4xl mb-4">📄</div>
                                            <p className="text-gray-500">暂无数据</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                sortedTasks.map((task) => (
                                    <tr key={task.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedTasks.has(task.id)}
                                                onChange={(e) => handleSelectTask(task.id, e.target.checked)}
                                                className="rounded border-gray-300"
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <div>
                                                <div className="text-sm font-medium text-gray-900">
                                                    {task.name}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {task.id}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {task.description}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <div
                                                    className={`h-2 w-2 rounded-full ${getStatusColor(
                                                        task.status
                                                    )}`}
                                                />
                                                <span className="text-sm text-gray-700">
                                                    {task.status}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {task.modelService}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {task.inferenceMethod}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-24 bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="bg-blue-600 h-2 rounded-full"
                                                        style={{ width: `${task.progress}%` }}
                                                    ></div>
                                                </div>
                                                <span className="text-sm text-gray-700">
                                                    {task.progress}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {task.createTime}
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
