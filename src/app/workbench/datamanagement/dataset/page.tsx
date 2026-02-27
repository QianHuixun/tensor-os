"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Plus, Search, RefreshCw, MoreVertical, Trash2 } from "lucide-react"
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
    const totalPages = Math.ceil(filteredDatasets.length / pageSize)
    const paginatedDatasets = filteredDatasets.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    )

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
                    <Link href= "/workbench/datamanagement/dataset/create-dataset">
                        <Button className="bg-primary hover:bg-primary/90">
                            <Plus className="h-4 w-4 mr-2" />
                            创建数据集
                        </Button>
                    </Link>
                </div>

                {/* 搜索和筛选 */}
                <div className="flex items-center gap-2">
                    {/* 搜索输入框 */}
                    <div className="relative">
                        <Search className="text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                        <Input
                            placeholder="请输入"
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
                        <thead className="bg-muted/30 border-b">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    数据集名称/ID
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    数据格式
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    最新版本
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    数据量
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    更新时间
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    创建时间
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    创建者
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-medium text-text-background">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {paginatedDatasets.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                                        暂无数据
                                    </td>
                                </tr>
                            ) : (
                                paginatedDatasets.map((dataset) => (
                                    <tr key={dataset.id} className="hover:bg-muted/30">
                                        <td className="px-4 py-3">
                                            <Link href={`/workbench/datamanagement/dataset/dataset-details/${dataset.id}`}>
                                                <div className="cursor-pointer hover:text-primary">
                                                    <div className="text-sm font-medium text-foreground">
                                                        {dataset.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground mt-1">
                                                        {dataset.id}
                                                    </div>
                                                </div>
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-text-background">
                                            {dataset.dataFormat}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-text-background">
                                            {dataset.latestVersion}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-text-background">
                                            {dataset.dataVolume}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-text-background">
                                            {dataset.updateTime}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-text-background">
                                            {dataset.createTime}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-text-background">
                                            {dataset.creator}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-primary hover:text-primary/90"
                                                    onClick={() => handleCreateNewVersion(dataset.id)}
                                                >
                                                    新建版本
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem
                                                            variant="destructive"
                                                            onClick={() => deleteDataset(dataset.id)}
                                                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                        >
                                                            <Trash2 className="h-4 w-4 mr-2" />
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
                                        ? "bg-primary text-white"
                                        : "text-muted-foreground hover:bg-muted"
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
