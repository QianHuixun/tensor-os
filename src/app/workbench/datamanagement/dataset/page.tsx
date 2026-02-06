"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Plus, Search, RefreshCw, MoreVertical, HelpCircle, Trash2 } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Dataset } from "@/src/lib/types"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"

export default function DatasetPage() {
    const router = useRouter()
    const [filterTab, setFilterTab] = useState<"all" | "myCreated">("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [datasets, setDatasets] = useState<Dataset[]>([])
    
    // 从localStorage加载数据集
    useEffect(() => {
        const loadDatasets = () => {
            const storedDatasets = localStorage.getItem("datasets")
            if (storedDatasets) {
                try {
                    const parsed = JSON.parse(storedDatasets)
                    setDatasets(parsed)
                } catch (error) {
                    console.error("Failed to parse datasets from localStorage:", error)
                }
            }
        }

        loadDatasets()

        // 监听数据集更新事件
        const handleDatasetsUpdated = () => {
            loadDatasets()
        }

        window.addEventListener("datasetsUpdated", handleDatasetsUpdated)
        return () => {
            window.removeEventListener("datasetsUpdated", handleDatasetsUpdated)
        }
    }, [])
    
    const handleCreateNewVersion = (datasetId: string) => {
        router.push(`/workbench/datamanagement/dataset/create-new-version?datasetId=${datasetId}`)
    }

    // 删除数据集
    const handleDeleteDataset = async (datasetId: string) => {
        // 确认删除
        if (!confirm("确定要删除该数据集吗？此操作不可恢复。")) {
            return
        }

        try {
            // 先找到要删除的数据集（用于后续删除S3文件）
            const datasetToDelete = datasets.find((dataset) => dataset.id === datasetId)

            if (!datasetToDelete) {
                return
            }

            // 如果是本地上传的数据集，需要从 S3 删除所有版本的文件
            // 在删除UI之前先删除S3文件，确保数据一致性
            if (datasetToDelete.uploadType === "local") {
                try {
                    // 获取存储配置
                    const storageConfig = getStorageConfig()
                    const s3Provider = new S3Provider(storageConfig)
                    
                    // 收集所有需要删除的文件
                    const allFilesToDelete: Array<{ fileName: string; fileKey: string }> = []
                    
                    // 1. 从数据集本身获取初始版本的文件
                    if (datasetToDelete.files && datasetToDelete.files.length > 0) {
                        datasetToDelete.files.forEach((file) => {
                            if (file.fileKey) {
                                allFilesToDelete.push({
                                    fileName: file.fileName,
                                    fileKey: file.fileKey,
                                })
                            }
                        })
                    }
                    
                    // 2. 从版本数据中获取所有版本的文件
                    const storedVersions = localStorage.getItem("datasetVersions")
                    if (storedVersions) {
                        try {
                            const versions: Array<{
                                datasetId?: string
                                version: string
                                files?: Array<{
                                    fileName: string
                                    filePath: string
                                    fileSize: number
                                    fileUrl: string
                                    fileKey: string
                                }>
                                uploadType: string
                            }> = JSON.parse(storedVersions)
                            
                            // 查找所有属于该数据集的版本
                            const datasetVersions = versions.filter((v) => {
                                // 如果有datasetId字段，直接匹配
                                if (v.datasetId) {
                                    return v.datasetId === datasetId
                                }
                                // 否则，如果是本地上传且有文件，通过文件路径判断
                                // 文件路径格式：datasets/${dataset.name}/${version}/...
                                if (v.uploadType === "local" && v.files && v.files.length > 0) {
                                    const firstFileKey = v.files[0].fileKey
                                    if (firstFileKey && firstFileKey.startsWith(`datasets/${datasetToDelete.name}/`)) {
                                        return true
                                    }
                                }
                                return false
                            })
                            
                            // 收集所有版本的文件
                            datasetVersions.forEach((version) => {
                                if (version.files && version.files.length > 0) {
                                    version.files.forEach((file) => {
                                        if (file.fileKey && !allFilesToDelete.some(f => f.fileKey === file.fileKey)) {
                                            allFilesToDelete.push({
                                                fileName: file.fileName,
                                                fileKey: file.fileKey,
                                            })
                                        }
                                    })
                                }
                            })
                            
                            // 删除版本数据
                            const remainingVersions = versions.filter((v) => {
                                if (v.datasetId) {
                                    return v.datasetId !== datasetId
                                }
                                // 兼容旧数据：通过文件路径判断
                                if (v.uploadType === "local" && v.files && v.files.length > 0) {
                                    const firstFileKey = v.files[0].fileKey
                                    if (firstFileKey && firstFileKey.startsWith(`datasets/${datasetToDelete.name}/`)) {
                                        return false
                                    }
                                }
                                return true
                            })
                            localStorage.setItem("datasetVersions", JSON.stringify(remainingVersions))
                        } catch (error) {
                            console.error("解析版本数据失败:", error)
                        }
                    }
                    
                    // 删除所有文件
                    if (allFilesToDelete.length > 0) {
                        const deletePromises = allFilesToDelete.map(async (file) => {
                            try {
                                await s3Provider.deleteFile(file.fileKey)
                                console.log("✓ S3 文件删除成功:", file.fileKey)
                                return { success: true, file: file.fileName, key: file.fileKey }
                            } catch (error) {
                                console.error(`✗ 删除文件失败 ${file.fileKey}:`, error)
                                if (error instanceof Error) {
                                    console.error("错误详情:", error.message)
                                    if (error.stack) {
                                        console.error("错误堆栈:", error.stack)
                                    }
                                }
                                return { success: false, file: file.fileName, key: file.fileKey, error: error instanceof Error ? error.message : String(error) }
                            }
                        })
                        
                        const results = await Promise.all(deletePromises)
                        const successCount = results.filter(r => r.success).length
                        const failedResults = results.filter(r => !r.success)
                        
                        if (failedResults.length > 0) {
                            console.error("删除失败的文件:")
                            failedResults.forEach(result => {
                                console.error(`  - ${result.file} (${result.key}): ${result.error}`)
                            })
                            alert(`警告：成功删除 ${successCount}/${allFilesToDelete.length} 个文件，部分文件删除失败。\n\n失败的文件:\n${failedResults.map(r => `- ${r.file}`).join('\n')}\n\n请检查控制台日志获取详细信息。`)
                        } else {
                            console.log(`✓ 成功删除所有版本的文件，共 ${allFilesToDelete.length} 个文件`)
                        }
                    } else {
                        console.warn("没有找到需要删除的文件")
                    }
                } catch (s3Error) {
                    console.error("删除S3文件时出错:", s3Error)
                    if (s3Error instanceof Error) {
                        console.error("错误详情:", s3Error.message)
                        if (s3Error.stack) {
                            console.error("错误堆栈:", s3Error.stack)
                        }
                    }
                    const errorMessage = s3Error instanceof Error ? s3Error.message : "未知错误"
                    alert(`删除S3文件时出错: ${errorMessage}\n\n数据集信息已从列表中移除，但S3文件可能未完全删除，请手动检查。`)
                }
            } else if (datasetToDelete.uploadType === "link" && datasetToDelete.giteaRepo) {
                // 公共链接类型，需要删除 Gitea 仓库和版本数据
                try {
                    // 删除 Gitea 仓库
                    const { giteaService } = await import("@/src/services/gitea")
                    await giteaService.deleteRepository(
                        datasetToDelete.giteaRepo.owner,
                        datasetToDelete.giteaRepo.repo
                    )
                    console.log("✓ Gitea 仓库删除成功:", `${datasetToDelete.giteaRepo.owner}/${datasetToDelete.giteaRepo.repo}`)
                } catch (giteaError) {
                    console.error("删除 Gitea 仓库失败:", giteaError)
                    if (giteaError instanceof Error) {
                        console.error("错误详情:", giteaError.message)
                    }
                    // 即使 Gitea 删除失败，也继续删除本地数据
                    alert(`警告：删除 Gitea 仓库失败，但数据集信息已从列表中移除。\n错误: ${giteaError instanceof Error ? giteaError.message : "未知错误"}`)
                }
                
                // 删除版本数据
                const storedVersions = localStorage.getItem("datasetVersions")
                if (storedVersions) {
                    try {
                        const versions: Array<{ datasetId?: string; uploadType: string }> = JSON.parse(storedVersions)
                        const remainingVersions = versions.filter((v) => {
                            if (v.datasetId) {
                                return v.datasetId !== datasetId
                            }
                            return true
                        })
                        localStorage.setItem("datasetVersions", JSON.stringify(remainingVersions))
                    } catch (error) {
                        console.error("删除版本数据失败:", error)
                    }
                }
            }

            // 从 UI 中移除
            const updatedDatasets = datasets.filter((dataset) => dataset.id !== datasetId)
            setDatasets(updatedDatasets)
            localStorage.setItem("datasets", JSON.stringify(updatedDatasets))

            // 触发更新事件
            window.dispatchEvent(new Event("datasetsUpdated"))
        } catch (error) {
            console.error("删除数据集失败:", error)
            if (error instanceof Error) {
                console.error("错误详情:", error.message, error.stack)
            }
            alert("删除数据集失败，请重试")
            // 重新加载数据
            const storedDatasets = localStorage.getItem("datasets")
            if (storedDatasets) {
                try {
                    const parsed = JSON.parse(storedDatasets)
                    setDatasets(parsed)
                } catch (e) {
                    console.error("Failed to reload datasets:", e)
                }
            }
        }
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
                        <Button className="bg-blue-600 hover:bg-blue-700" >
                            <Plus className="h-4 w-4 mr-2" />
                            创建数据集
                        </Button>
                    </Link>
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
                                    <td colSpan={9} className="px-4 py-12 text-center text-gray-500">
                                        暂无数据
                                    </td>
                                </tr>
                            ) : (
                                paginatedDatasets.map((dataset) => (
                                    <tr key={dataset.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <Link href={`/workbench/datamanagement/dataset/dataset-details/${dataset.id}`}>
                                                <div className="cursor-pointer hover:text-blue-600">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {dataset.name}
                                                    </div>
                                                    <div className="text-xs text-gray-500 mt-1">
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
                                                    className="text-blue-600 hover:text-blue-700"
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
                                                            onClick={() => handleDeleteDataset(dataset.id)}
                                                            className="text-red-600 focus:text-red-600 focus:bg-red-50"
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
