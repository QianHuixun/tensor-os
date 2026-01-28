"use client"

import { useState } from "react"
import { Plus, Search, RefreshCw, MoreVertical, HelpCircle } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Dataset } from "@/src/types"


export default function DatasetPage() {
    const [filterTab, setFilterTab] = useState<"all" | "myCreated">("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    // 示例数据
    const datasets: Dataset[] = [
        {
            id: "ds-20260121164429-8zggg",
            name: "test",
            dataFormat: "模型精调·文本生成>继续预训练",
            latestVersion: "V1",
            status: "导入完成",
            dataVolume: 1,
            updateTime: "2026-01-21 16:44",
            createTime: "2026-01-21 16:44",
            creator: "211"
        }
    ]

    // 过滤数据集
    const filteredDatasets = datasets.filter((dataset) => {
        if (filterTab === "myCreated" && dataset.creator !== "211") {
            return false
        }
        if (searchQuery && !dataset.name.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false
        }
        return true
    })

    // 分页
    const totalPages = Math.ceil(filteredDatasets.length / pageSize)
    const paginatedDatasets = filteredDatasets.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    )

    const getStatusColor = (status: string) => {
        switch (status) {
            case "导入完成":
                return "bg-green-500"
            case "导入中":
                return "bg-yellow-500"
            case "失败":
                return "bg-red-500"
            default:
                return "bg-gray-500"
        }
    }

    return (
        <div className="space-y-6 p-6">
            {/* 标题和描述 */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <h1 className="text-3xl font-bold">数据集</h1>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                    统一管理数据集,支持多版本管理和数据集共享,可在模型精调中使用数据集
                </p>
            </div>

            {/* 操作栏 */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    {/* 创建数据集按钮 */}
                    <Button className="bg-blue-600 hover:bg-blue-700">
                        <Plus className="h-4 w-4 mr-2" />
                        创建数据集
                    </Button>
                </div>

                {/* 搜索和筛选 */}
                <div className="flex items-center gap-2">
                    {/* 搜索输入框 */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Q 请输入"
                            className="pl-9 w-64"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                                setCurrentPage(1) // 重置到第一页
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
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    数据集名称/ID
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    数据格式
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    最新版本
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    状态
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    数据量
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    更新时间
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    创建时间
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    创建者
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {paginatedDatasets.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-12 text-center text-gray-500">
                                        暂无数据
                                    </td>
                                </tr>
                            ) : (
                                paginatedDatasets.map((dataset) => (
                                    <tr key={dataset.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <div>
                                                <div className="text-sm font-medium text-gray-900">
                                                    {dataset.name}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {dataset.id}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {dataset.dataFormat}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {dataset.latestVersion}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <div
                                                    className={`h-2 w-2 rounded-full ${getStatusColor(
                                                        dataset.status
                                                    )}`}
                                                />
                                                <span className="text-sm text-gray-700">
                                                    {dataset.status}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {dataset.dataVolume}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {dataset.updateTime}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {dataset.createTime}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {dataset.creator}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-blue-600 hover:text-blue-700"
                                                >
                                                    新建版本
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 分页控件 */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                    >
                        <span className="sr-only">上一页</span>
                        ←
                    </Button>
                    <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`px-3 py-1 text-sm rounded ${
                                    currentPage === page
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-600 hover:bg-gray-100"
                                }`}
                            >
                                {page}
                            </button>
                        ))}
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                            setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                        }
                        disabled={currentPage === totalPages}
                    >
                        <span className="sr-only">下一页</span>
                        →
                    </Button>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        value={pageSize}
                        onChange={(e) => {
                            setPageSize(Number(e.target.value))
                            setCurrentPage(1)
                        }}
                        className="h-9 px-3 border rounded-md text-sm bg-white"
                    >
                        <option value={10}>10条/页</option>
                        <option value={30}>30条/页</option>
                        <option value={50}>50条/页</option>
                    </select>
                </div>
            </div>
        </div>
    )
}
