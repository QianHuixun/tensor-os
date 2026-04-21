"use client"

import { Suspense, useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, X, Cloud, AlertCircle, Database } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
} from "@/src/components/ui/field"
import { Card, CardContent } from "@/src/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/src/components/ui/dialog"
import { ProgressBar } from "@/src/components/ui/progress-bar"
import { useDrag } from "@/src/app/hooks/useDrag"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import type { Dataset, DatasetVersion } from "@/src/lib/types"
import { getDatasets, getDatasetVersions, replaceDatasets, replaceDatasetVersions } from "@/src/services/metadata"
import { useDatasetStore } from "@/src/lib/stores/dataset/dataset.store"
import { useDatasetVersionStore } from "@/src/lib/stores/dataset/dataset-version.store"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"
import { formatDateTime } from "@/src/lib/utils/formatdatetime"

function CreateNewVersionContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const datasetId = searchParams.get("datasetId")
    const updateDataset = useDatasetStore((s) => s.updateDataset)
    const addVersion = useDatasetVersionStore((s) => s.addVersion)
    
    const [dataset, setDataset] = useState<Dataset | null>(null)
    const [version, setVersion] = useState("")
    const [description, setDescription] = useState("")
    const maxDescriptionLength = 300
    const [uploadType, setUploadType] = useState<"local" | "link" | "tos">("local")
    const [publicLink, setPublicLink] = useState("")
    const [fileError, setFileError] = useState("")
    const [isUploading, setIsUploading] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [currentUploadFile, setCurrentUploadFile] = useState("")
    const [uploadedCount, setUploadedCount] = useState(0)

    // 加载数据集信息
    useEffect(() => {
        if (!datasetId) {
            // 如果没有数据集ID，返回上一页
            router.back()
            return
        }

        const loadDataset = async () => {
            try {
                const datasets = await getDatasets()
                const foundDataset = datasets.find((d) => d.id === datasetId)
                if (foundDataset) {
                    setDataset(foundDataset)
                    // 计算下一个版本号
                    const currentVersion = foundDataset.latestVersion || "V1"
                    const versionNum = parseInt(currentVersion.replace("V", "")) || 1
                    setVersion(`V${versionNum + 1}`)

                    // 如果是公共链接匹配的数据集，预填充公共链接
                    if (foundDataset.uploadType === "link" && foundDataset.publicLink) {
                        setPublicLink(foundDataset.publicLink)
                        setUploadType("link")
                    }
                } else {
                    alert("未找到数据集")
                    router.back()
                }
            } catch (error) {
                console.error("Failed to load datasets metadata:", error)
                router.back()
            }
        }

        loadDataset()
    }, [datasetId, router])

    const {
        isDragging,
        fileInputRef,
        selectedFiles,
        setSelectedFiles,
        handleDragEnter,
        handleDragLeave,
        handleDragOver,
        handleClick,
    } = useDrag()

    // 文件验证
    const validateFiles = (files: File[]): string | null => {
        // 检查文件数量
        if (files.length === 0) {
            return "请至少选择一个文件"
        }
        return null
    }

    // 处理文件选择（带验证）
    const handleFileSelectWithValidation = (files: FileList | null) => {
        if (!files || files.length === 0) {
            setFileError("请至少选择一个文件")
            return
        }

        const newFiles = Array.from(files)
        const allFiles = [...selectedFiles, ...newFiles]
        
        // 验证文件
        const error = validateFiles(allFiles)
        if (error) {
            setFileError(error)
            return
        }

        setFileError("")
        setSelectedFiles(allFiles)
    }

    // 删除文件
    const handleRemoveFile = (index: number) => {
        const newFiles = selectedFiles.filter((_, i) => i !== index)
        setSelectedFiles(newFiles)
        if (newFiles.length === 0) {
            setFileError("请至少选择一个文件")
        } else {
            setFileError("")
        }
    }

    // 处理提交
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // 检查数据集是否存在
        if (!dataset) {
            alert("数据集信息不存在")
            return
        }

        const trimmedPublicLink = publicLink.trim()

        // 验证必填项
        if (!version.trim()) {
            alert("请输入版本号")
            return
        }

        // 验证文件上传
        if (uploadType === "local") {
            const error = validateFiles(selectedFiles)
            if (error) {
                setFileError(error)
                return
            }
            // 初始化上传进度状态
            setUploadedCount(0)
            setUploadProgress(0)
            setCurrentUploadFile("")
        } else if (uploadType === "link") {
            if (!trimmedPublicLink) {
                alert("请输入公共链接地址")
                return
            }
            
            // 验证：新建版本必须是同一个公共链接
            if (dataset.uploadType === "link" && dataset.publicLink) {
                // 标准化链接（移除末尾的 .git 和斜杠，统一比较）
                const normalizeUrl = (url: string) => {
                    return url.trim().replace(/\.git$/, "").replace(/\/$/, "").toLowerCase()
                }
                
                const originalLink = normalizeUrl(dataset.publicLink)
                const newLink = normalizeUrl(trimmedPublicLink)
                
                if (originalLink !== newLink) {
                    alert(`新建版本必须使用相同的公共链接。\n\n原始链接: ${dataset.publicLink}\n当前链接: ${trimmedPublicLink}\n\n请使用相同的链接创建新版本。`)
                    return
                }
            }
            
            // 检查数据集是否有 Gitea 仓库信息
            if (!dataset.giteaRepo) {
                alert("数据集缺少 Gitea 仓库信息，无法创建新版本")
                return
            }
        }

        setIsUploading(true)

        try {
            if (uploadType === "local") {
                const storageConfig = getStorageConfig()
                const s3Provider = new S3Provider(storageConfig)
                // 上传文件到 S3（保留文件夹结构）
                const uploadedFiles = []
                const totalFiles = selectedFiles.length

                for (let i = 0; i < selectedFiles.length; i++) {
                    const file = selectedFiles[i]
                    setCurrentUploadFile(file.name)

                    const contentType = file.type || "application/jsonl"
                    // 获取文件的相对路径（如果是文件夹上传）
                    const fileWithPath = file as File & { webkitRelativePath?: string }
                    const relativePath = fileWithPath.webkitRelativePath || file.name
                    
                    try {
                        // 上传文件到 S3，保留完整的文件夹结构和文件名
                        const result = await s3Provider.uploadFile({
                            file: file,
                            filename: relativePath, // 完整的相对路径，包括文件夹和文件名
                            contentType: contentType,
                            folder: `datasets/${dataset.name}/${version}`, // 基础路径
                        })

                        uploadedFiles.push({
                            fileName: file.name,
                            filePath: relativePath, // 保留相对路径
                            fileSize: file.size,
                            fileUrl: result.url,
                            fileKey: result.key,
                        })

                        // 更新上传进度
                        const progress = Math.round(((i + 1) / totalFiles) * 100)
                        setUploadProgress(progress)
                        setUploadedCount(i + 1)
                    } catch (error) {
                        console.error(`上传文件 ${file.name} 失败:`, error)
                        throw new Error(`上传文件 ${file.name} 失败: ${error instanceof Error ? error.message : "未知错误"}`)
                    }
                }

                // 保存版本信息到数据库
                const now = new Date()
                const versionData: DatasetVersion = {
                    datasetId: dataset.id, // 添加数据集ID，用于删除时查找所有版本
                    version,
                    description,
                    files: uploadedFiles,
                    uploadType: "local",
                    createTime: now.toISOString(),
                    updateTime: now.toISOString(),
                }

                const existingVersions = await getDatasetVersions()

                // 检查是否已经有V1版本数据，如果没有，将数据集本身的文件信息作为V1保存
                const hasV1 = existingVersions.some((v) =>
                    v.datasetId === dataset.id && v.version === "V1"
                )

                if (!hasV1 && dataset.files && dataset.files.length > 0) {
                    const v1VersionData: DatasetVersion = {
                        datasetId: dataset.id,
                        version: "V1",
                        description: "",
                        files: dataset.files,
                        uploadType: dataset.uploadType || "local",
                        createTime: dataset.createTime,
                        updateTime: dataset.createTime,
                    }
                    existingVersions.push(v1VersionData)
                }

                existingVersions.push(versionData)
                await replaceDatasetVersions(existingVersions)

                // 更新数据集信息：最新版本、数据量、更新时间
                try {
                    const datasets = await getDatasets()
                    const datasetIndex = datasets.findIndex((d) => d.id === dataset.id)

                    if (datasetIndex !== -1) {
                        const formattedTime = formatDateTime(now)

                        datasets[datasetIndex] = {
                            ...datasets[datasetIndex],
                            latestVersion: version, // 使用用户输入的版本号
                            dataVolume: uploadedFiles.length, // 使用上传的文件数
                            updateTime: formattedTime, // 使用当前时间
                        }

                        await replaceDatasets(datasets)
                        addVersion(versionData)
                        updateDataset(dataset.id, {
                            latestVersion: version,
                            dataVolume: uploadedFiles.length,
                            updateTime: formattedTime,
                        })
                    }
                } catch (error) {
                    console.error("更新数据集信息失败:", error)
                }
            } else if (uploadType === "link") {
                // 处理公共链接：执行 git push 到 Gitea
                if (!dataset.giteaRepo) {
                    throw new Error("数据集缺少 Gitea 仓库信息")
                }

                // 标准化公共链接（确保是 .git 结尾的 Git 仓库链接）
                let sourceGitUrl = trimmedPublicLink
                if (!sourceGitUrl.endsWith(".git")) {
                    sourceGitUrl = sourceGitUrl.endsWith("/") 
                        ? sourceGitUrl + ".git" 
                        : sourceGitUrl + "/.git"
                }

                // 显示进度
                setUploadProgress(10)
                setCurrentUploadFile("正在 clone 源仓库...")

                let commitHash: string | null = null
                try {
                    // 调用 API 执行 git push
                    const { apiClient } = await import("@/src/lib/request/api")
                    
                    // 使用 axios 的 timeout 配置（10分钟）
                    const result = await apiClient.post("/api/git/push", {
                        sourceGitUrl: sourceGitUrl,
                        giteaRepoUrl: dataset.giteaRepo.cloneUrl,
                        owner: dataset.giteaRepo.owner,
                        repo: dataset.giteaRepo.repo,
                    }, {
                        timeout: 10 * 60 * 1000, // 10分钟超时
                    })

                    console.log("Git push 成功:", result.data)
                    commitHash = result.data.commitHash || null

                    setUploadProgress(100)
                    setCurrentUploadFile("Git push 完成")
                } catch (fetchError: unknown) {
                    if (fetchError instanceof Error && fetchError.name === "AbortError") {
                        throw new Error("Git 操作超时（10分钟），请检查网络连接或仓库大小")
                    }
                    throw fetchError
                }

                // 保存版本信息到数据库
                    const now = new Date()
                    const versionData: DatasetVersion = {
                        datasetId: dataset.id,
                        version,
                        description,
                        publicLink: trimmedPublicLink,
                        uploadType: "link",
                        commitHash: commitHash ?? undefined, // 保存 commit hash，用于版本快照
                        createTime: now.toISOString(),
                        updateTime: now.toISOString(),
                        giteaRepo: dataset.giteaRepo, // 使用相同的 Gitea 仓库信息
                    }

                    const existingVersions = await getDatasetVersions()

                    // 检查是否已经有V1版本数据，如果没有，将数据集本身的文件信息作为V1保存
                    const hasV1 = existingVersions.some((v) =>
                        v.datasetId === dataset.id && v.version === "V1"
                    )

                    if (!hasV1 && dataset.files && dataset.files.length > 0) {
                        const v1VersionData: DatasetVersion = {
                            datasetId: dataset.id,
                            version: "V1",
                            description: "",
                            files: dataset.files,
                            uploadType: dataset.uploadType || "local",
                            createTime: dataset.createTime,
                            updateTime: dataset.createTime,
                        }
                        existingVersions.push(v1VersionData)
                    }

                    existingVersions.push(versionData)
                    await replaceDatasetVersions(existingVersions)

                // 更新数据集信息：最新版本、更新时间（公共链接没有文件，数据量不变）
                    try {
                        const datasets = await getDatasets()
                        const datasetIndex = datasets.findIndex((d) => d.id === dataset.id)

                        if (datasetIndex !== -1) {
                            const formattedTime = formatDateTime(now)

                            datasets[datasetIndex] = {
                                ...datasets[datasetIndex],
                                latestVersion: version, // 使用用户输入的版本号
                                updateTime: formattedTime, // 使用当前时间
                                publicLink: datasets[datasetIndex].publicLink || trimmedPublicLink,
                                // 数据量保持不变（公共链接没有文件）
                            }

                            await replaceDatasets(datasets)
                            addVersion(versionData)
                            updateDataset(dataset.id, {
                                latestVersion: version,
                                updateTime: formattedTime,
                                publicLink: datasets[datasetIndex].publicLink || trimmedPublicLink,
                            })
                        }
                    } catch (error) {
                        console.error("更新数据集信息失败:", error)
                    }
            }

            // 上传完成，重置状态
            setUploadProgress(100)
            setCurrentUploadFile("")
            setUploadedCount(0)

            // 返回上一页
            router.back()
        } catch (error) {
            console.error("创建版本失败:", error)
            alert(`创建版本失败: ${error instanceof Error ? error.message : "未知错误"}`)
            setUploadProgress(0)
            setCurrentUploadFile("")
            setUploadedCount(0)
        } finally {
            setIsUploading(false)
        }
    }

    // 处理取消
    const handleCancel = () => {
        router.back()
    }

    // 自定义拖拽处理（带验证）
    const handleDropWithValidation = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        handleDragLeave(e)
        
        const droppedFiles = e.dataTransfer.files
        handleFileSelectWithValidation(droppedFiles)
    }

    // 自定义文件夹输入处理（带验证）
    const handleFolderInputChangeWithValidation = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFileSelectWithValidation(e.target.files)
        if (fileInputRef.current) {
            fileInputRef.current.value = ""
        }
    }

    // 如果数据集未加载，显示加载状态
    if (!dataset) {
        return (
            <div className="console-page flex items-center justify-center">
                <div className="text-center">
                    <p className="text-[13px] text-[#697386]">加载中...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="console-page">
            <div className="console-shell space-y-5">
                {/* 头部 */}
                <div className="console-header">
                    <div className="space-y-2">
                        <div className="console-title-row">
                            <Button variant="ghost" size="icon-sm" onClick={handleCancel} aria-label="返回">
                                <ArrowLeft className="size-4" />
                            </Button>
                            <div className="console-icon">
                                <Database className="size-4" />
                            </div>
                            <h1 className="console-title">新建版本</h1>
                        </div>
                        <p className="console-description">
                            为数据集 {dataset.name} 上传新版本数据。
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* 版本号 */}
                    <Card className="gap-0 py-0">
                        <CardContent className="p-4">
                            <FieldGroup>
                                <Field>
                                    <div className="flex items-center gap-2">
                                        <FieldLabel htmlFor="version">
                                            版本号
                                            <span className="text-destructive ml-1">*</span>
                                        </FieldLabel>
                                    </div>
                                    <Input
                                        id="version"
                                        value={version}
                                        onChange={(e) => setVersion(e.target.value)}
                                        className="w-32"
                                        required
                                    />
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {/* 版本描述 */}
                    <Card className="gap-0 py-0">
                        <CardContent className="p-4">
                            <FieldGroup>
                                <Field>
                                    <FieldLabel htmlFor="description">
                                        版本描述
                                    </FieldLabel>
                                    <FieldDescription>
                                        描述本次版本和数据集的用途、差异、所做的修改等,便于对比不同版本
                                    </FieldDescription>
                                    <textarea
                                        id="description"
                                        placeholder="请输入版本描述"
                                        value={description}
                                        onChange={(e) => {
                                            if (e.target.value.length <= maxDescriptionLength) {
                                                setDescription(e.target.value)
                                            }
                                        }}
                                        className="min-h-[100px] w-full resize-y px-3 py-2 outline-none focus:border-[#155db8] focus:ring-3 focus:ring-[#155db8]/15"
                                        rows={4}
                                    />
                                    <div className="mt-1 text-right text-xs text-[#697386]">
                                        {description.length}/{maxDescriptionLength}
                                    </div>
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {/* 用途与格式 */}
                    <Card className="gap-0 py-0">
                        <CardContent className="p-4">
                            <FieldGroup>
                                <Field>
                                    <FieldLabel>
                                        用途与格式
                                        <span className="text-destructive ml-1">*</span>
                                    </FieldLabel>
                                    <div className="rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-3 text-[13px] text-[#4f5b6f]">
                                        {dataset?.dataFormat || "加载中..."}
                                    </div>
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {/* 文件上传 */}
                    <Card className="gap-0 py-0">
                        <CardContent className="p-4">
                            <FieldGroup>
                                <Field>
                                    <FieldLabel>
                                        文件上传
                                        <span className="text-destructive ml-1">*</span>
                                    </FieldLabel>
                                    
                                    {/* 上传方式选择 */}
                                    <div className="mb-4 grid gap-3 md:grid-cols-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setUploadType("local")
                                                setFileError("")
                                            }}
                                            className={`h-9 rounded-[4px] border px-4 text-[13px] transition-colors ${
                                                uploadType === "local"
                                                    ? "border-[#155db8] bg-[#155db8] text-white"
                                                    : "border-[#dfe5ee] bg-white text-[#4f5b6f] hover:bg-[#eef4ff] hover:text-[#155db8]"
                                            }`}
                                        >
                                            上传数据集
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setUploadType("link")
                                                setFileError("")
                                            }}
                                            className={`h-9 rounded-[4px] border px-4 text-[13px] transition-colors ${
                                                uploadType === "link"
                                                    ? "border-[#155db8] bg-[#155db8] text-white"
                                                    : "border-[#dfe5ee] bg-white text-[#4f5b6f] hover:bg-[#eef4ff] hover:text-[#155db8]"
                                            }`}
                                        >
                                            公共链接匹配
                                        </button>
                                    </div>

                                    {/* 本地上传区域 */}
                                    {uploadType === "local" && (
                                        <div className="space-y-3">
                                            {/* 隐藏的文件输入（支持文件夹） */}
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                {...({ webkitdirectory: "" } as React.InputHTMLAttributes<HTMLInputElement> & {
                                                    webkitdirectory?: string
                                                })}
                                                multiple
                                                accept=".jsonl"
                                                className="hidden"
                                                onChange={handleFolderInputChangeWithValidation}
                                            />
                                            
                                            {/* 上传区域 */}
                                            <div
                                                onClick={handleClick}
                                                onDragEnter={handleDragEnter}
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDropWithValidation}
                                                className={`console-dropzone ${isDragging ? "console-dropzone-active" : ""}`}
                                            >
                                                <Cloud className="mb-4 size-12 text-[#8b95a6]" />
                                                <p className="mb-2 text-[13px] text-[#4f5b6f]">
                                                    点击此处上传文件,可拖拽多个文件或文件夹到此处上传
                                                </p>
                                            </div>

                                            {/* 已选择的文件列表 */}
                                            {selectedFiles.length > 0 && (
                                                <div className="space-y-2">
                                                    {selectedFiles.map((file, index) => {
                                                        // 获取文件的相对路径（如果是文件夹上传）
                                                        const fileWithPath = file as File & { webkitRelativePath?: string }
                                                        const relativePath = fileWithPath.webkitRelativePath || file.name
                                                        const displayPath = relativePath !== file.name ? relativePath : file.name
                                                        
                                                        return (
                                                            <div
                                                                key={index}
                                                                className="flex items-center justify-between rounded-[4px] border border-[#e6eaf0] bg-[#fbfcfe] p-3"
                                                            >
                                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="truncate text-[13px] font-medium text-[#171c26]" title={displayPath}>
                                                                            {displayPath}
                                                                        </div>
                                                                        <div className="text-xs text-[#697386]">
                                                                            {formatFileSize(file.size)}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveFile(index)}
                                                                    className="ml-2 rounded-[4px] p-1 hover:bg-[#eef4ff]"
                                                                >
                                                                    <X className="size-4 text-[#697386]" />
                                                                </button>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            )}

                                            {/* 错误提示 */}
                                            {fileError && (
                                                <div className="flex items-start gap-2 rounded-[4px] border border-destructive/30 bg-destructive/10 p-3">
                                                    <AlertCircle className="h-5 w-5 text-destructive mt-0.5 shrink-0" />
                                                    <p className="text-sm text-destructive">{fileError}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* 公共链接输入 */}
                                    {uploadType === "link" && (
                                        <div className="space-y-3">
                                            <Input
                                                placeholder="请输入公共链接地址（必须与数据集原始链接相同）"
                                                value={publicLink}
                                                onChange={(e) => setPublicLink(e.target.value)}
                                                disabled={dataset?.uploadType === "link" && !!dataset?.publicLink}
                                            />
                                            <div className="text-[13px] text-[#697386]">
                                                {dataset?.uploadType === "link" && dataset?.publicLink
                                                    ? `新建版本必须使用相同的公共链接。原始链接: ${dataset.publicLink}`
                                                    : "请输入可公开访问的数据集链接地址（Git 仓库链接）"}
                                            </div>
                                            {dataset?.uploadType === "link" && dataset?.publicLink && (
                                                <div className="rounded-[4px] bg-[#eef4ff] p-2 text-[13px] text-[#155db8]">
                                                    提示：新建版本将在 Gitea 仓库基础上执行一次 Git push，使用相同的链接。
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {/* 上传进度弹窗 */}
                    <Dialog open={isUploading}>
                        <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
                            <DialogHeader>
                                <DialogTitle>
                                    {uploadType === "local" ? "上传文件" : "执行 Git 操作"}
                                </DialogTitle>
                                <DialogDescription>
                                    {uploadType === "local" 
                                        ? "正在上传文件到 S3 对象存储，请稍候..."
                                        : "正在执行 Git push 操作，请稍候..."}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">
                                            {uploadType === "local" 
                                                ? `当前文件: ${currentUploadFile || "准备中..."}`
                                                : currentUploadFile || "准备中..."}
                                        </span>
                                        {uploadType === "local" && (
                                        <span className="text-muted-foreground font-medium">
                                            {uploadedCount} / {selectedFiles.length}
                                        </span>
                                        )}
                                    </div>
                                    <ProgressBar value={uploadProgress} aria-label="上传进度" />
                                    <div className="text-sm text-muted-foreground text-center">
                                        进度: {uploadProgress}%
                                    </div>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* 底部按钮 */}
                    <div className="console-actionbar">
                      <div className="flex items-center justify-end gap-3 md:ml-auto">
                        <Button
                            type="submit"
                            className="h-8 px-4"
                            disabled={isUploading}
                        >
                            {isUploading ? "上传中..." : "新建"}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancel}
                            disabled={isUploading}
                            className="h-8 px-4"
                        >
                            取消
                        </Button>
                      </div>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default function CreateNewVersionPage() {
    return (
        <Suspense fallback={<div className="console-page flex items-center justify-center text-[13px] text-[#697386]">加载中...</div>}>
            <CreateNewVersionContent />
        </Suspense>
    )
}
