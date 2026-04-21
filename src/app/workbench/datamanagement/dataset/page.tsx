"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Database, Plus, Search, RefreshCw, MoreVertical, Trash2 } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { useDatasetStore } from "@/src/lib/stores/dataset/dataset.store"

export default function DatasetPage() {
    const router = useRouter()
    const [filterTab] = useState<"all" | "myCreated">("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const datasets = useDatasetStore((s) => s.datasets)
    const isLoading = useDatasetStore((s) => s.isLoading)
    const fetchDatasets = useDatasetStore((s) => s.fetchDatasets)
    const deleteDataset = useDatasetStore((s) => s.deleteDataset)

    useEffect(() => {
        void fetchDatasets()
    }, [fetchDatasets])

    const handleCreateNewVersion = (datasetId: string) => {
        router.push(`/workbench/datamanagement/dataset/create-new-version?datasetId=${datasetId}`)
    }

    // 过滤数据集
    const filteredDatasets = datasets.filter((dataset) => {
        if (filterTab === "myCreated") {
            return false
        }
        if (searchQuery && !dataset.name.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false
        }
        return true
    })

    // 分页
    const totalPages = Math.max(1, Math.ceil(filteredDatasets.length / pageSize))
    const paginatedDatasets = filteredDatasets.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    )

    return (
        <div className="console-page space-y-5">
            {/* 标题和描述 */}
            <div className="border-b border-[#e6eaf0] pb-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-8 items-center justify-center rounded-[6px] border border-[#dbe7f6] bg-[#eef4ff] text-[#155db8]">
                                <Database className="size-4" />
                            </div>
                            <h1 className="text-[22px] font-semibold text-[#171c26]">数据集</h1>
                        </div>
                        <p className="max-w-3xl text-[13px] leading-6 text-[#697386]">
                            统一管理数据集，支持多版本管理和共享，可在模型精调中直接使用。
                        </p>
                    </div>
                </div>
            </div>

            {/* 操作栏 */}
            <div className="flex flex-col gap-3 rounded-[6px] border border-[#e6eaf0] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                    {/* 创建数据集按钮 */}
                    <Link href= "/workbench/datamanagement/dataset/create-dataset">
                        <Button className="h-8 rounded-[4px] bg-[#155db8] px-3 text-[13px] hover:bg-[#0f4f9f]">
                            <Plus className="mr-1.5 size-3.5" />
                            创建数据集
                        </Button>
                    </Link>
                    <span className="text-[13px] text-[#697386]">共 {filteredDatasets.length} 个数据集</span>
                </div>

                {/* 搜索和筛选 */}
                <div className="flex items-center gap-2">
                    {/* 搜索输入框 */}
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8b95a6]" />
                        <Input
                            placeholder="请输入"
                            className="h-8 rounded-[4px] border-[#dfe5ee] bg-white pl-8 text-[13px] shadow-none focus-visible:ring-[#155db8]/15"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                                setCurrentPage(1) // 重置到第一页
                            }}
                        />
                    </div>
                    {/* 刷新按钮 */}
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff] hover:text-[#155db8]"
                        onClick={() => void fetchDatasets()}
                        disabled={isLoading}
                    >
                        <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
                    </Button>
                </div>
            </div>

            {/* 数据表格 */}
            <div className="overflow-hidden rounded-[6px] border border-[#e6eaf0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b border-[#e6eaf0] bg-[#f8fafc]">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    数据集名称/ID
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    数据格式
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    最新版本
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    数据量
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    更新时间
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    创建时间
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    创建者
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-[#4f5b6f]">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#edf1f6]">
                            {paginatedDatasets.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="mb-3 flex size-12 items-center justify-center rounded-[6px] bg-[#eef4ff] text-[#8b95a6]">
                                                <Database className="size-6" />
                                            </div>
                                            <p className="text-[13px] text-[#697386]">暂无数据</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedDatasets.map((dataset) => (
                                    <tr key={dataset.id} className="transition-colors hover:bg-[#f8fbff]">
                                        <td className="px-4 py-3">
                                            <Link href={`/workbench/datamanagement/dataset/dataset-details/${dataset.id}`}>
                                                <div className="cursor-pointer">
                                                    <div className="text-[13px] font-medium text-[#171c26] hover:text-[#155db8]">
                                                        {dataset.name}
                                                    </div>
                                                    <div className="mt-1 text-xs text-[#8b95a6]">
                                                        {dataset.id}
                                                    </div>
                                                </div>
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {dataset.dataFormat}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-[4px] border border-[#dbe7f6] bg-[#eef4ff] px-2 py-0.5 text-xs font-medium text-[#155db8]">
                                                {dataset.latestVersion}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {dataset.dataVolume}
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {dataset.updateTime}
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {dataset.createTime}
                                        </td>
                                        <td className="px-4 py-3 text-[13px] text-[#4f5b6f]">
                                            {dataset.creator}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 rounded-[4px] px-2 text-[13px] text-[#155db8] hover:bg-[#eef4ff] hover:text-[#0f4f9f]"
                                                    onClick={() => handleCreateNewVersion(dataset.id)}
                                                >
                                                    新建版本
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="size-8 rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff]">
                                                            <MoreVertical className="size-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem
                                                            variant="destructive"
                                                            onClick={() => deleteDataset(dataset.id)}
                                                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                        >
                                                            <Trash2 className="mr-2 size-4" />
                                                            删除
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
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
            <div className="flex flex-col gap-3 rounded-[6px] border border-[#e6eaf0] bg-white px-3 py-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)] md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff]"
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
                                className={`h-8 min-w-8 rounded-[4px] px-2 text-[13px] ${
                                    currentPage === page
                                        ? "bg-[#155db8] text-white"
                                        : "text-[#697386] hover:bg-[#eef4ff] hover:text-[#155db8]"
                                }`}
                            >
                                {page}
                            </button>
                        ))}
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff]"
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
                        className="h-8 rounded-[4px] border border-[#dfe5ee] bg-white px-3 text-[13px] text-[#4f5b6f] outline-none"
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
