"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { ArrowLeft, Plus, MoreVertical, FileText, Info, Folder, AlertTriangle } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Dataset, FileItem } from "@/src/types"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogMedia,
} from "@/src/components/ui/alert-dialog"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { formatFileSize } from "@/src/utils/formatfilesize"
import { DatasetVersion } from "@/src/types"

export default function DatasetDetailsPage() {
    const router = useRouter()
    const params = useParams()
    const datasetId = params.details as string

    const [dataset, setDataset] = useState<Dataset | null>(null)
    const [versions, setVersions] = useState<DatasetVersion[]>([])
    const [selectedVersion, setSelectedVersion] = useState<DatasetVersion | null>(null)
    const [activeTab, setActiveTab] = useState<"preview" | "details">("preview")
    const [selectedFile, setSelectedFile] = useState<FileItem | null>(null)
    const [fileContent, setFileContent] = useState<string>("")
    const [isLoadingContent, setIsLoadingContent] = useState(false)
    const [contentError, setContentError] = useState<string>("")
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [versionToDelete, setVersionToDelete] = useState<DatasetVersion | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)


    // 从 Gitea 加载文件列表
    const loadFilesFromGitea = async (
        owner: string, 
        repo: string, 
        commitHash?: string, // 使用 commit hash 来获取特定版本的文件快照
        branch?: string
    ): Promise<FileItem[]> => {
        try {
            const { giteaService } = await import("@/src/services/gitea")
            
            // 如果指定了 commit hash，使用 commit hash 来获取文件（版本快照）
            if (commitHash) {
                console.log(`使用 commit hash 加载文件快照: ${commitHash}`)
                const files = await giteaService.getRepositoryFiles(owner, repo, commitHash)
                console.log(`从 Gitea 加载文件列表成功: ${files.length} 个文件 (commit: ${commitHash.substring(0, 7)})`)
                return files
            }
            
            // 如果没有指定 commit hash，使用分支（获取最新内容）
            // 如果没有指定分支，先获取分支列表，找到默认分支
            let branchToUse = branch
            if (!branchToUse) {
                try {
                    const branches = await giteaService.getBranches(owner, repo)
                    // 优先使用 main，否则使用 master，否则使用第一个分支
                    branchToUse = branches.find(b => b.name === "main")?.name || 
                                  branches.find(b => b.name === "master")?.name || 
                                  branches[0]?.name || 
                                  "main"
                    console.log("自动检测到的默认分支:", branchToUse)
                } catch (error) {
                    console.warn("获取分支列表失败，尝试使用默认分支:", error)
                    // 如果获取分支失败，尝试 main 和 master
                    branchToUse = "main"
                }
            }
            
            const files = await giteaService.getRepositoryFiles(owner, repo, branchToUse)
            console.log(`从 Gitea 加载文件列表成功: ${files.length} 个文件 (分支: ${branchToUse})`)
            return files
        } catch (error) {
            console.error("从 Gitea 加载文件列表失败:", error)
            // 如果 main 分支失败，尝试 master 分支
            if (branch === "main" || !branch) {
                try {
                    console.log("尝试使用 master 分支...")
                    const { giteaService } = await import("@/src/services/gitea")
                    const files = await giteaService.getRepositoryFiles(owner, repo, "master")
                    console.log(`使用 master 分支成功: ${files.length} 个文件`)
                    return files
                } catch (masterError) {
                    console.error("使用 master 分支也失败:", masterError)
                }
            }
            return []
        }
    }

    // 加载数据集信息和版本的函数
    const loadDatasetAndVersions = async () => {
        if (!datasetId) {
            router.back()
            return
        }

        let foundDataset: Dataset | null = null

        // 加载数据集信息
        const storedDatasets = localStorage.getItem("datasets")
        if (storedDatasets) {
            try {
                const datasets: Dataset[] = JSON.parse(storedDatasets)
                foundDataset = datasets.find((d) => d.id === datasetId) || null
                if (foundDataset) {
                    setDataset(foundDataset)
                } else {
                    alert("未找到数据集")
                    router.back()
                    return
                }
            } catch (error) {
                console.error("Failed to parse datasets:", error)
                router.back()
                return
            }
        } else {
            alert("未找到数据集")
            router.back()
            return
        }

        if (!foundDataset) return

        // 加载版本信息
        const storedVersions = localStorage.getItem("datasetVersions")
        if (storedVersions) {
            try {
                const allVersions: DatasetVersion[] = JSON.parse(storedVersions)
                // 筛选出属于该数据集的版本
                let datasetVersions = allVersions.filter((v) => {
                    if (v.datasetId) {
                        return v.datasetId === datasetId
                    }
                    // 兼容旧数据：通过文件路径判断
                    if (v.uploadType === "local" && v.files && v.files.length > 0) {
                        const firstFileKey = v.files[0].fileKey
                        if (firstFileKey && firstFileKey.startsWith(`datasets/${foundDataset!.name}/`)) {
                            return true
                        }
                    }
                    return false
                })

                // 如果是公共链接匹配的版本，从 Gitea 加载文件列表
                for (const version of datasetVersions) {
                    if (version.uploadType === "link" && version.giteaRepo) {
                        try {
                            // 使用 commit hash 来获取特定版本的文件快照
                            const files = await loadFilesFromGitea(
                                version.giteaRepo.owner,
                                version.giteaRepo.repo,
                                version.commitHash // 使用版本保存的 commit hash
                            )
                            version.files = files
                        } catch (error) {
                            console.error(`加载版本 ${version.version} 的文件列表失败:`, error)
                        }
                    }
                }

                // 按版本号排序（V2 > V1）
                datasetVersions.sort((a, b) => {
                    const aNum = parseInt(a.version.replace("V", "")) || 0
                    const bNum = parseInt(b.version.replace("V", "")) || 0
                    return bNum - aNum
                })

                // 如果从datasetVersions中没有找到V1，但数据集本身有文件或 giteaRepo，添加V1版本
                const hasV1InVersions = datasetVersions.some(v => v.version === "V1")
                if (!hasV1InVersions) {
                    // 如果是公共链接匹配的数据集，从 Gitea 加载文件
                    if (foundDataset.uploadType === "link" && foundDataset.giteaRepo) {
                        try {
                            // 查找 V1 版本的 commit hash（如果存在）
                            const v1VersionInStorage = datasetVersions.find(v => v.version === "V1")
                            const commitHash = v1VersionInStorage?.commitHash
                            
                            const files = await loadFilesFromGitea(
                                foundDataset.giteaRepo.owner,
                                foundDataset.giteaRepo.repo,
                                commitHash // 使用 V1 版本的 commit hash（如果存在）
                            )
                            const v1Version: DatasetVersion = {
                                datasetId: foundDataset.id,
                                version: "V1",
                                description: "",
                                files: files,
                                uploadType: "link",
                                commitHash: commitHash, // 保存 commit hash
                                createTime: foundDataset.createTime,
                                updateTime: foundDataset.updateTime,
                                giteaRepo: foundDataset.giteaRepo,
                            }
                            datasetVersions.push(v1Version)
                        } catch (error) {
                            console.error("从 Gitea 加载 V1 版本文件失败:", error)
                        }
                    } else if (foundDataset.files && foundDataset.files.length > 0) {
                        // 本地上传的数据集
                        const v1Version: DatasetVersion = {
                            datasetId: foundDataset.id,
                            version: "V1",
                            description: "",
                            files: foundDataset.files,
                            uploadType: foundDataset.uploadType || "local",
                            createTime: foundDataset.createTime,
                            updateTime: foundDataset.updateTime,
                        }
                        datasetVersions.push(v1Version)
                    }
                    
                    // 重新排序
                    if (datasetVersions.length > 0) {
                        datasetVersions.sort((a, b) => {
                            const aNum = parseInt(a.version.replace("V", "")) || 0
                            const bNum = parseInt(b.version.replace("V", "")) || 0
                            return bNum - aNum
                        })
                    }
                }

                setVersions(datasetVersions)

                // 如果有版本，默认选中第一个
                if (datasetVersions.length > 0) {
                    setSelectedVersion(datasetVersions[0])
                }
            } catch (error) {
                console.error("Failed to parse versions:", error)
            }
        } else {
            // 如果没有版本数据，检查数据集是否有文件或 giteaRepo
            if (foundDataset.uploadType === "link" && foundDataset.giteaRepo) {
                // 公共链接匹配的数据集，从 Gitea 加载文件
                try {
                    // 注意：如果没有版本数据，无法获取 commit hash，只能获取最新内容
                    // 这种情况下，应该从版本数据中查找 commit hash
                    const storedVersions = localStorage.getItem("datasetVersions")
                    let commitHash: string | undefined = undefined
                    if (storedVersions) {
                        try {
                            const allVersions: DatasetVersion[] = JSON.parse(storedVersions)
                            const v1Version = allVersions.find(
                                v => v.datasetId === foundDataset.id && v.version === (foundDataset.latestVersion || "V1")
                            )
                            commitHash = v1Version?.commitHash
                        } catch {
                            // 忽略解析错误
                        }
                    }
                    
                    const files = await loadFilesFromGitea(
                        foundDataset.giteaRepo.owner,
                        foundDataset.giteaRepo.repo,
                        commitHash // 使用找到的 commit hash
                    )
                    const v1Version: DatasetVersion = {
                        datasetId: foundDataset.id,
                        version: foundDataset.latestVersion || "V1",
                        description: "",
                        files: files,
                        uploadType: "link",
                        commitHash: commitHash, // 保存 commit hash
                        createTime: foundDataset.createTime,
                        updateTime: foundDataset.updateTime,
                        giteaRepo: foundDataset.giteaRepo,
                    }
                    setVersions([v1Version])
                    setSelectedVersion(v1Version)
                } catch (error) {
                    console.error("从 Gitea 加载文件失败:", error)
                }
            } else if (foundDataset.files && foundDataset.files.length > 0) {
                // 本地上传的数据集
                const v1Version: DatasetVersion = {
                    datasetId: foundDataset.id,
                    version: foundDataset.latestVersion || "V1",
                    description: "",
                    files: foundDataset.files,
                    uploadType: foundDataset.uploadType || "local",
                    createTime: foundDataset.createTime,
                    updateTime: foundDataset.updateTime,
                }
                setVersions([v1Version])
                setSelectedVersion(v1Version)
            }
        }
    }

    // 加载数据集信息和版本
    useEffect(() => {
        loadDatasetAndVersions()

        // 监听数据集更新事件，当新建版本后自动刷新
        const handleDatasetsUpdated = () => {
            loadDatasetAndVersions()
        }

        window.addEventListener("datasetsUpdated", handleDatasetsUpdated)
        return () => {
            window.removeEventListener("datasetsUpdated", handleDatasetsUpdated)
        }
    }, [datasetId, router])

    // 加载文件内容
    const loadFileContent = async (file: FileItem) => {
        setIsLoadingContent(true)
        setContentError("")
        setFileContent("")

        // 检查是否为二进制文件
        const binaryExtensions = ['.parquet', '.pkl', '.bin', '.dat', '.zip', '.tar', '.gz', '.png', '.jpg', '.jpeg', '.gif', '.pdf']
        const isBinary = binaryExtensions.some(ext => file.fileName.toLowerCase().endsWith(ext))

        if (isBinary) {
            setContentError(`此文件类型 (${file.fileName.split('.').pop()?.toUpperCase()}) 为二进制格式，暂不支持预览`)
            setIsLoadingContent(false)
            return
        }

        try {
            // 如果是公共链接匹配的版本，从 Gitea 读取
            if (selectedVersion && selectedVersion.uploadType === "link" && selectedVersion.giteaRepo) {
                const { giteaService } = await import("@/src/services/gitea")
                
                // 优先使用 commit hash 来获取特定版本的文件内容
                const ref = selectedVersion.commitHash || "main"
                
                try {
                    const content = await giteaService.getFileContent(
                        selectedVersion.giteaRepo.owner,
                        selectedVersion.giteaRepo.repo,
                        file.fileKey, // fileKey 在 Gitea 模式下就是文件路径
                        ref // 使用 commit hash 或分支名称
                    )
                    setFileContent(content || "")
                } catch (error) {
                    // 如果使用 commit hash 失败，尝试使用分支
                    if (selectedVersion.commitHash) {
                        console.warn("使用 commit hash 获取文件失败，尝试使用分支:", error)
                        try {
                            const branches = await giteaService.getBranches(
                                selectedVersion.giteaRepo.owner,
                                selectedVersion.giteaRepo.repo
                            )
                            const branchToUse = branches.find(b => b.name === "main")?.name || 
                                              branches.find(b => b.name === "master")?.name || 
                                              branches[0]?.name || 
                                              "main"
                            const content = await giteaService.getFileContent(
                                selectedVersion.giteaRepo.owner,
                                selectedVersion.giteaRepo.repo,
                                file.fileKey,
                                branchToUse
                            )
                            setFileContent(content || "")
                        } catch (fallbackError) {
                            throw fallbackError
                        }
                    } else {
                        throw error
                    }
                }
            } else {
                // 本地上传的版本，从 S3 读取
                const storageConfig = getStorageConfig()
                const s3Provider = new S3Provider(storageConfig)
                const content = await s3Provider.getFileContentByKey(file.fileKey)
                setFileContent(content || "")
            }
        } catch (error) {
            console.error("加载文件内容失败:", error)
            const errorMessage = error instanceof Error ? error.message : "未知错误"
            setContentError(`加载文件失败: ${errorMessage}`)
            // 如果是目录错误，提供更友好的提示
            if (errorMessage.includes('目录')) {
                setContentError('无法读取文件：选择的路径是一个目录，不是文件')
            }
        } finally {
            setIsLoadingContent(false)
        }
    }

    // 处理文件选择
    const handleFileSelect = (file: FileItem) => {
        setSelectedFile(file)
        if (file.fileKey) {
            loadFileContent(file)
        }
    }

    // 处理新建版本
    const handleCreateNewVersion = () => {
        router.push(`/workbench/datamanagement/dataset/create-new-version?datasetId=${datasetId}`)
    }

    // 打开删除确认对话框
    const handleDeleteVersionClick = (version: DatasetVersion) => {
        setVersionToDelete(version)
        setDeleteDialogOpen(true)
    }

    // 处理删除版本
    const handleDeleteVersion = async () => {
        if (!versionToDelete) return
        
        // 浏览器环境判断
        if (typeof window === "undefined") return

        setIsDeleting(true)
        setDeleteDialogOpen(false)

        try {
            // 计算需要删除的版本（包括该版本及之后的所有版本）
            const versionNum = parseInt(versionToDelete.version.replace("V", "")) || 0
            const versionsToDelete = versions.filter((v) => {
                const vNum = parseInt(v.version.replace("V", "")) || 0
                return vNum >= versionNum
            })
            
            // 找到目标版本（要回退到的版本，即删除版本的前一个版本）
            const targetVersion = versions.find((v) => {
                const vNum = parseInt(v.version.replace("V", "")) || 0
                return vNum === versionNum - 1
            })

            // 如果是公共链接匹配的版本，执行 git revert
            if (versionToDelete.uploadType === "link" && versionToDelete.giteaRepo && dataset?.giteaRepo) {
                // 如果没有目标版本（删除的是 V1），删除整个仓库
                if (!targetVersion) {
                    try {
                        const { giteaService } = await import("@/src/services/gitea")
                        await giteaService.deleteRepository(
                            dataset.giteaRepo.owner,
                            dataset.giteaRepo.repo
                        )
                        console.log("✓ Gitea 仓库删除成功:", `${dataset.giteaRepo.owner}/${dataset.giteaRepo.repo}`)
                    } catch (giteaError) {
                        console.error("删除 Gitea 仓库失败:", giteaError)
                        if (giteaError instanceof Error) {
                            console.error("错误详情:", giteaError.message)
                        }
                        alert(`警告：删除 Gitea 仓库失败，但版本信息已从列表中移除。\n错误: ${giteaError instanceof Error ? giteaError.message : "未知错误"}`)
                    }
                } else if (targetVersion.commitHash) {
                    // 有目标版本，执行 git revert
                    try {
                        console.log(`正在执行 git revert，回退到版本 ${targetVersion.version} (commit: ${targetVersion.commitHash.substring(0, 7)})`)
                        
                        const response = await fetch("/api/git/revert", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                                giteaRepoUrl: dataset.giteaRepo.cloneUrl,
                                owner: dataset.giteaRepo.owner,
                                repo: dataset.giteaRepo.repo,
                                targetCommitHash: targetVersion.commitHash,
                            }),
                        })

                        if (!response.ok) {
                            const errorData = await response.json().catch(() => ({ error: "未知错误" }))
                            throw new Error(errorData.message || errorData.error || "Git revert 失败")
                        }

                        const result = await response.json()
                        console.log("Git revert 成功:", result)
                    } catch (revertError) {
                        console.error("Git revert 失败:", revertError)
                        const errorMessage = revertError instanceof Error ? revertError.message : "未知错误"
                        alert(`Git revert 失败: ${errorMessage}\n\n版本信息将从列表中移除，但 Gitea 仓库可能未回退。`)
                    }
                } else {
                    console.warn("目标版本缺少 commit hash，跳过 git revert")
                }
            }
            
            // 如果是本地上传的版本，需要从 S3 删除所有需要删除的版本的文件
            // 收集所有需要删除的版本的文件
            const allFilesToDelete: Array<{ fileName: string; fileKey: string; version: string }> = []
            for (const version of versionsToDelete) {
                if (version.uploadType === "local" && version.files && version.files.length > 0) {
                    version.files.forEach((file) => {
                        if (file.fileKey) {
                            allFilesToDelete.push({
                                fileName: file.fileName,
                                fileKey: file.fileKey,
                                version: version.version,
                            })
                        }
                    })
                }
            }

            if (allFilesToDelete.length > 0) {
                try {
                    // 获取存储配置
                    const storageConfig = getStorageConfig()
                    const s3Provider = new S3Provider(storageConfig)

                    // 删除所有文件

                    const deletePromises = allFilesToDelete.map(async (file) => {
                        try {
                            await s3Provider.deleteFile(file.fileKey)
                            console.log(`✓ S3 文件删除成功 (${file.version}): ${file.fileKey}`)
                            return { success: true, file: file.fileName, key: file.fileKey, version: file.version }
                        } catch (error) {
                            console.error(`✗ 删除文件失败 ${file.fileKey}:`, error)
                            if (error instanceof Error) {
                                console.error("错误详情:", error.message)
                                if (error.stack) {
                                    console.error("错误堆栈:", error.stack)
                                }
                            }
                            return {
                                success: false,
                                file: file.fileName,
                                key: file.fileKey,
                                version: file.version,
                                error: error instanceof Error ? error.message : String(error),
                            }
                        }
                    })

                    const results = await Promise.all(deletePromises)
                    const successCount = results.filter((r) => r.success).length
                    const failedResults = results.filter((r) => !r.success)

                    if (failedResults.length > 0) {
                        console.error("删除失败的文件:")
                        failedResults.forEach((result) => {
                            console.error(`  - ${result.file} (${result.version}, ${result.key}): ${result.error}`)
                        })
                        alert(
                            `警告：成功删除 ${successCount}/${allFilesToDelete.length} 个文件，部分文件删除失败。\n\n失败的文件:\n${failedResults.map((r) => `- ${r.file} (${r.version})`).join("\n")}\n\n请检查控制台日志获取详细信息。`
                        )
                    } else {
                        console.log(`✓ 成功删除所有版本的文件，共 ${allFilesToDelete.length} 个文件`)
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
                    alert(`删除S3文件时出错: ${errorMessage}\n\n版本信息已从列表中移除，但S3文件可能未完全删除，请手动检查。`)
                }
            }

            // 从localStorage中删除所有需要删除的版本数据
            const storedVersions = localStorage.getItem("datasetVersions")
            if (storedVersions) {
                try {
                    const allVersions: DatasetVersion[] = JSON.parse(storedVersions)
                    const versionsToDeleteSet = new Set(versionsToDelete.map(v => v.version))
                    const remainingVersions = allVersions.filter((v) => {
                        // 如果有datasetId和version字段，直接匹配
                        if (v.datasetId && v.version) {
                            return !(v.datasetId === versionToDelete.datasetId && versionsToDeleteSet.has(v.version))
                        }
                        // 兼容旧数据：通过文件路径判断
                        if (v.uploadType === "local" && v.files && v.files.length > 0 && dataset) {
                            const firstFileKey = v.files[0].fileKey
                            for (const version of versionsToDelete) {
                                if (firstFileKey && firstFileKey.startsWith(`datasets/${dataset.name}/${version.version}/`)) {
                                    return false
                                }
                            }
                        }
                        return true
                    })
                    localStorage.setItem("datasetVersions", JSON.stringify(remainingVersions))
                } catch (error) {
                    console.error("删除版本数据失败:", error)
                }
            }

            // 从UI中移除所有需要删除的版本
            const updatedVersions = versions.filter((v) => {
                const vNum = parseInt(v.version.replace("V", "")) || 0
                return vNum < versionNum
            })
            setVersions(updatedVersions)

            // 更新数据集列表
            const storedDatasets = localStorage.getItem("datasets")
            if (storedDatasets && dataset) {
                try {
                    const datasets: Dataset[] = JSON.parse(storedDatasets)
                    
                    if (updatedVersions.length === 0) {
                        // 如果没有其他版本了，删除该数据集
                        const remainingDatasets = datasets.filter((d) => d.id !== datasetId)
                        localStorage.setItem("datasets", JSON.stringify(remainingDatasets))
                        
                        // 触发更新事件
                        window.dispatchEvent(new Event("datasetsUpdated"))
                        
                        // 跳转回数据集列表页
                        alert("该数据集的所有版本已删除，数据集已从列表中移除")
                        router.push("/workbench/datamanagement/dataset")
                        return
                    } else {
                        // 如果还有其他版本，更新数据集信息为最新版本的信息
                        // 按版本号排序，获取最新的版本
                        const sortedVersions = [...updatedVersions].sort((a, b) => {
                            const aNum = parseInt(a.version.replace("V", "")) || 0
                            const bNum = parseInt(b.version.replace("V", "")) || 0
                            return bNum - aNum
                        })
                        const latestVersion = sortedVersions[0]

                        // 计算最新版本的数据量
                        const latestDataVolume = latestVersion.files?.length || 0
                        
                        // 获取最新版本的更新时间，如果没有则使用当前时间
                        // 格式化时间为 "YYYY-MM-DD HH:mm" 格式，与列表页保持一致
                        let latestUpdateTime: string
                        if (latestVersion.updateTime) {
                            // 如果已经是格式化的字符串，直接使用；否则格式化
                            if (latestVersion.updateTime.includes("T")) {
                                latestUpdateTime = new Date(latestVersion.updateTime).toLocaleString("zh-CN", {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: false,
                                }).replace(/\//g, "-").replace(/,/g, "")
                            } else {
                                latestUpdateTime = latestVersion.updateTime
                            }
                        } else if (latestVersion.createTime) {
                            if (latestVersion.createTime.includes("T")) {
                                latestUpdateTime = new Date(latestVersion.createTime).toLocaleString("zh-CN", {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: false,
                                }).replace(/\//g, "-").replace(/,/g, "")
                            } else {
                                latestUpdateTime = latestVersion.createTime
                            }
                        } else {
                            latestUpdateTime = new Date().toLocaleString("zh-CN", {
                                year: "numeric",
                                month: "2-digit",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: false,
                            }).replace(/\//g, "-").replace(/,/g, "")
                        }

                        // 特殊处理：如果删除的是V1版本，且该版本是从数据集本身创建的，需要从数据集中移除文件引用
                        const shouldClearFiles = versionToDelete.version === "V1" && 
                            dataset.files && 
                            dataset.files.length > 0 &&
                            versionToDelete.files?.some((vFile) =>
                                dataset.files?.some((dFile) => dFile.fileKey === vFile.fileKey)
                            )

                        // 更新数据集信息
                        const updatedDatasets = datasets.map((d) => {
                            if (d.id === datasetId) {
                                return {
                                    ...d,
                                    latestVersion: latestVersion.version,
                                    dataVolume: latestDataVolume,
                                    updateTime: latestUpdateTime,
                                    // 如果删除的是V1且文件匹配，清空文件引用；否则保持原样
                                    files: shouldClearFiles ? [] : d.files,
                                }
                            }
                            return d
                        })
                        localStorage.setItem("datasets", JSON.stringify(updatedDatasets))
                        
                        // 更新当前数据集状态
                        setDataset((prev) => {
                            if (prev) {
                                return {
                                    ...prev,
                                    latestVersion: latestVersion.version,
                                    dataVolume: latestDataVolume,
                                    updateTime: latestUpdateTime,
                                    files: shouldClearFiles ? [] : prev.files,
                                }
                            }
                            return prev
                        })
                    }
                } catch (error) {
                    console.error("更新数据集失败:", error)
                }
            }

            // 如果删除的是当前选中的版本，切换到其他版本或清空选择
            if (selectedVersion?.version === versionToDelete.version) {
                if (updatedVersions.length > 0) {
                    setSelectedVersion(updatedVersions[0])
                } else {
                    setSelectedVersion(null)
                }
                setSelectedFile(null)
                setFileContent("")
            }

            // 触发更新事件
            window.dispatchEvent(new Event("datasetsUpdated"))
        } catch (error) {
            console.error("删除版本失败:", error)
            if (error instanceof Error) {
                console.error("错误详情:", error.message, error.stack)
            }
            alert("删除版本失败，请重试")
            // 重新加载数据
            loadDatasetAndVersions()
        }
    }

    if (!dataset) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-gray-500">加载中...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-8xl mx-auto p-6">
                {/* 头部 */}
                <div className="mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => router.back()}
                                className="h-9 w-9"
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                            <div className="flex items-center gap-3">
                                <Folder className="h-6 w-6 text-gray-600" />
                                <h1 className="text-2xl font-bold">{dataset.name}</h1>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                onClick={handleCreateNewVersion}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                新建版本
                            </Button>
                        </div>
                    </div>

                    {/* 数据集元数据 */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm text-gray-600">
                        <div>
                            <span className="font-medium">数据格式:</span> {dataset.dataFormat}
                        </div>
                        <div>
                            <span className="font-medium">创建者:</span> {dataset.creator}
                        </div>
                        <div>
                            <span className="font-medium">创建时间:</span> {dataset.createTime}
                        </div>
                        <div>
                            <span className="font-medium">更新时间:</span> {dataset.updateTime}
                        </div>
                    </div>
                </div>

                <div className="flex gap-6">
                    {/* 左侧：版本列表 */}
                    <div className="w-80 bg-white rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-semibold">共{versions.length}版本</h2>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={handleCreateNewVersion}
                            >
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="space-y-2 max-h-[calc(100vh-300px)] overflow-y-auto">
                            {versions.map((version) => (
                                <div
                                    key={version.version}
                                    onClick={() => {
                                        setSelectedVersion(version)
                                        setActiveTab("preview")
                                        setSelectedFile(null)
                                        setFileContent("")
                                    }}
                                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                                        selectedVersion?.version === version.version
                                            ? "bg-blue-50 border border-blue-200"
                                            : "hover:bg-gray-50 border border-transparent"
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-medium text-gray-900">
                                            {version.version}
                                        </span>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <MoreVertical className="h-3 w-3" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    variant="destructive"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleDeleteVersionClick(version)
                                                    }}
                                                    className="text-red-600 focus:text-red-600 focus:bg-red-50"
                                                >
                                                    删除版本
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        数据量 {version.files?.length || 0} · 版本描述{" "}
                                        {version.description || "无"}...
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 右侧：内容区域 */}
                    <div className="flex-1 bg-white rounded-lg border">
                        {selectedVersion ? (
                            <>
                                {/* 标签页 */}
                                <div className="border-b">
                                    <div className="flex gap-4 px-6">
                                        <button
                                            onClick={() => setActiveTab("preview")}
                                            className={`py-3 px-1 border-b-2 transition-colors ${
                                                activeTab === "preview"
                                                    ? "border-blue-600 text-blue-600 font-medium"
                                                    : "border-transparent text-gray-500 hover:text-gray-700"
                                            }`}
                                        >
                                            数据预览
                                        </button>
                                        <button
                                            onClick={() => setActiveTab("details")}
                                            className={`py-3 px-1 border-b-2 transition-colors ${
                                                activeTab === "details"
                                                    ? "border-blue-600 text-blue-600 font-medium"
                                                    : "border-transparent text-gray-500 hover:text-gray-700"
                                            }`}
                                        >
                                            版本详情
                                        </button>
                                    </div>
                                </div>

                                <div className="p-6">
                                    {activeTab === "preview" ? (
                                        <div className="flex gap-6 h-[calc(100vh-400px)]">
                                            {/* 文件列表 */}
                                            <div className="w-80 border rounded-lg overflow-hidden">
                                                <div className="p-3 bg-gray-50 border-b font-medium text-sm">
                                                    文件列表 ({selectedVersion.files?.length || 0})
                                                </div>
                                                <div className="overflow-y-auto h-[calc(100vh-450px)]">
                                                    {selectedVersion.files && selectedVersion.files.length > 0 ? (
                                                        selectedVersion.files.map((file, index) => (
                                                            <div
                                                                key={index}
                                                                onClick={() => handleFileSelect(file)}
                                                                className={`p-3 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                                                                    selectedFile?.fileKey === file.fileKey
                                                                        ? "bg-blue-50 border-l-2 border-l-blue-600"
                                                                        : ""
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <FileText className="h-4 w-4 text-gray-400" />
                                                                    <span className="text-sm font-medium text-gray-900 truncate">
                                                                        {file.fileName}
                                                                    </span>
                                                                </div>
                                                                <div className="text-xs text-gray-500">
                                                                    {formatFileSize(file.fileSize)}
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="p-6 text-center text-gray-500">
                                                            暂无文件
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* 文件预览 */}
                                            <div className="flex-1 border rounded-lg overflow-hidden">
                                                {selectedFile ? (
                                                    <div className="h-full flex flex-col">
                                                        <div className="p-3 bg-gray-50 border-b">
                                                            <div className="text-sm font-medium">
                                                                {selectedFile.fileName}
                                                            </div>
                                                            <div className="text-xs text-gray-500 mt-1">
                                                                存储于您的TOS路径: {selectedFile.fileKey}
                                                            </div>
                                                        </div>
                                                        <div className="flex-1 overflow-auto p-4">
                                                            {isLoadingContent ? (
                                                                <div className="flex items-center justify-center h-full">
                                                                    <p className="text-gray-500">加载中...</p>
                                                                </div>
                                                            ) : contentError ? (
                                                                <div className="flex items-center justify-center h-full">
                                                                    <div className="text-center">
                                                                        <Info className="h-12 w-12 text-yellow-500 mx-auto mb-3" />
                                                                        <p className="text-gray-600">{contentError}</p>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <pre className="text-sm whitespace-pre-wrap wrap-break-word overflow-x-auto">
                                                                    {fileContent || "请选择文件预览"}
                                                                </pre>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="h-full flex items-center justify-center">
                                                        <div className="text-center">
                                                            <Folder className="h-16 w-16 text-blue-400 mx-auto mb-4" />
                                                            <p className="text-gray-500">请选择一个文件预览</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-6 h-133">
                                            <div>
                                                <h3 className="text-lg font-semibold mb-2">
                                                    {selectedVersion.version}
                                                </h3>
                                                <p className="text-gray-600 mb-4">
                                                    {selectedVersion.description || "无描述"}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-6">
                                                <div>
                                                    <div className="text-sm text-gray-500 mb-1">数据量</div>
                                                    <div className="text-lg font-semibold">
                                                        {selectedVersion.files?.length || 0}
                                                    </div>
                                                </div>
                                                {/* 占位盒 */}
                                                <div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-500 mb-1">创建时间</div>
                                                    <div className="text-lg font-semibold">
                                                        {selectedVersion.createTime
                                                            ? new Date(selectedVersion.createTime).toLocaleString("zh-CN", {
                                                                  year: "numeric",
                                                                  month: "2-digit",
                                                                  day: "2-digit",
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              }).replace(/\//g, "-")
                                                            : "未知"}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-500 mb-1">更新时间</div>
                                                    <div className="text-lg font-semibold">
                                                        {selectedVersion.updateTime
                                                            ? new Date(selectedVersion.updateTime).toLocaleString("zh-CN", {
                                                                  year: "numeric",
                                                                  month: "2-digit",
                                                                  day: "2-digit",
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              }).replace(/\//g, "-")
                                                            : selectedVersion.createTime
                                                            ? new Date(selectedVersion.createTime).toLocaleString("zh-CN", {
                                                                  year: "numeric",
                                                                  month: "2-digit",
                                                                  day: "2-digit",
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              }).replace(/\//g, "-")
                                                            : "未知"}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="h-[calc(100vh-300px)] flex items-center justify-center">
                                <div className="text-center">
                                    <Folder className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500">请选择一个版本查看详情</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 删除版本确认对话框 */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogMedia>
                            <AlertTriangle className="h-8 w-8 text-red-500" />
                        </AlertDialogMedia>
                        <AlertDialogTitle>确认删除版本</AlertDialogTitle>
                        <AlertDialogDescription>
                            {versionToDelete && (() => {
                                const versionNum = parseInt(versionToDelete.version.replace("V", "")) || 0
                                const laterVersions = versions.filter((v) => {
                                    const vNum = parseInt(v.version.replace("V", "")) || 0
                                    return vNum > versionNum
                                })
                                
                                if (laterVersions.length > 0) {
                                    return `删除版本 ${versionToDelete.version} 后，以下版本也将被删除：${laterVersions.map(v => v.version).join(", ")}。\n\n此操作将执行 Git revert，Gitea 仓库将回退到版本 ${versionToDelete.version} 之前的状态。\n\n此操作不可恢复，请谨慎操作。`
                                } else {
                                    return `确定要删除版本 ${versionToDelete.version} 吗？\n\n此操作不可恢复。`
                                }
                            })()}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={handleDeleteVersion}
                            disabled={isDeleting}
                        >
                            {isDeleting ? "删除中..." : "确定删除"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
