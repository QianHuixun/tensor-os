import { Dataset } from "@/src/lib/types"
import { getStorageConfig } from "../storage/config/storageconfig"
import { S3Provider } from "../storage/provider/s3"
import React from "react"

export function useDeleteDataset(
    datasets: Dataset[],
    setDatasets : React.Dispatch<React.SetStateAction<Dataset[]>>
) {
    // 删除数据集
    const handleDeleteDataset = React.useCallback(async (datasetId: string) => {
        // 浏览器环境判断,如果是服务端渲染则直接返回
        if (typeof window === "undefined") return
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
                                return { success: false, file: file.fileName, key: file.fileKey, error: error instanceof Error ? error.message : 
String(error) }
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
                            alert(`警告：成功删除 ${successCount}/${allFilesToDelete.length} 个文件，部分文件删除失败。\n\n失败的文
件:\n${failedResults.map(r => `- ${r.file}`).join('\n')}\n\n请检查控制台日志获取详细信息。`)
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
            } else {
                // 公共链接类型，只需要删除版本数据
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
    },[datasets, setDatasets])

    return {
        handleDeleteDataset
    }
}
