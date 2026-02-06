"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, X, Cloud, AlertCircle } from "lucide-react"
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
import { useDrag } from "@/src/app/hooks/useDrag"
import { S3Provider } from "@/src/app/storage/provider/s3"
import type { StorageConfig } from "@/src/app/storage/types"
import { Dataset } from "@/src/types"
import { formatFileSize } from "@/src/utils/formatfilesize"
import { formatDateTime } from "@/src/utils/formatdatetime"

export default function CreateNewVersionPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const datasetId = searchParams.get("datasetId")
    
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

        // 从localStorage加载数据集
        const storedDatasets = localStorage.getItem("datasets")
        if (storedDatasets) {
            try {
                const datasets: Dataset[] = JSON.parse(storedDatasets)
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
                console.error("Failed to parse datasets:", error)
                router.back()
            }
        } else {
            alert("未找到数据集")
            router.back()
        }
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
            // 配置 S3 存储
            const storageConfig: StorageConfig = {
                region: "auto",
                endpoint: "http://192.168.2.4:9000",
                accessKeyId: "jcJD6MuKOh9ETydLRXg2",
                secretAccessKey: "2ewS5UrYAdJTHnz8uMoqLclkpIy1FaVERO7vPx6K",
                bucketName: "tensor-os-dev",
            }

            const s3Provider = new S3Provider(storageConfig)

            if (uploadType === "local") {
                // 上传文件到 S3（保留文件夹结构）
                const uploadedFiles = []
                const totalFiles = selectedFiles.length

                for (let i = 0; i < selectedFiles.length; i++) {
                    const file = selectedFiles[i]
                    setCurrentUploadFile(file.name)

                    const contentType = file.type || "application/jsonl"
                    // 获取文件的相对路径（如果是文件夹上传）
                    const relativePath = (file as any).webkitRelativePath || file.name
                    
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

                // 保存版本信息到 localStorage
                const now = new Date()
                const versionData = {
                    datasetId: dataset.id, // 添加数据集ID，用于删除时查找所有版本
                    version,
                    description,
                    files: uploadedFiles,
                    uploadType: "local",
                    createTime: now.toISOString(),
                    updateTime: now.toISOString(),
                }

                // 这里应该保存到对应的数据集，暂时保存到 localStorage
                const existingVersions = JSON.parse(
                    localStorage.getItem("datasetVersions") || "[]"
                )
                
                // 检查是否已经有V1版本数据，如果没有，将数据集本身的文件信息作为V1保存
                const hasV1 = existingVersions.some((v: any) => 
                    v.datasetId === dataset.id && v.version === "V1"
                )
                
                if (!hasV1 && dataset.files && dataset.files.length > 0) {
                    // 创建V1版本数据
                    const v1VersionData = {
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
                localStorage.setItem("datasetVersions", JSON.stringify(existingVersions))

                // 更新数据集信息：最新版本、数据量、更新时间
                const storedDatasets = localStorage.getItem("datasets")
                if (storedDatasets && dataset) {
                    try {
                        const datasets: Dataset[] = JSON.parse(storedDatasets)
                        const datasetIndex = datasets.findIndex((d) => d.id === dataset.id)
                        
                        if (datasetIndex !== -1) {
                            // 更新数据集信息
                            const now = new Date()
                            const formattedTime = formatDateTime(now)
                            
                            datasets[datasetIndex] = {
                                ...datasets[datasetIndex],
                                latestVersion: version, // 使用用户输入的版本号
                                dataVolume: uploadedFiles.length, // 使用上传的文件数
                                updateTime: formattedTime, // 使用当前时间
                            }
                            
                            // 保存更新后的数据集列表
                            localStorage.setItem("datasets", JSON.stringify(datasets))
                            
                            // 触发更新事件，让列表页面刷新
                            window.dispatchEvent(new Event("datasetsUpdated"))
                        }
                    } catch (error) {
                        console.error("更新数据集信息失败:", error)
                    }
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
                    const controller = new AbortController()
                    const timeoutId = setTimeout(() => controller.abort(), 10 * 60 * 1000) // 10分钟超时
                    
                    const response = await fetch("/api/git/push", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            sourceGitUrl: sourceGitUrl,
                            giteaRepoUrl: dataset.giteaRepo.cloneUrl,
                            owner: dataset.giteaRepo.owner,
                            repo: dataset.giteaRepo.repo,
                        }),
                        signal: controller.signal,
                    })

                    clearTimeout(timeoutId)

                    if (!response.ok) {
                        const errorData = await response.json().catch(() => ({ error: "未知错误" }))
                        const errorMessage = errorData.message || errorData.error || `HTTP ${response.status}: ${response.statusText}`
                        throw new Error(errorMessage)
                    }

                    const result = await response.json()
                    console.log("Git push 成功:", result)
                    commitHash = result.commitHash || null

                    setUploadProgress(100)
                    setCurrentUploadFile("Git push 完成")
                } catch (fetchError: any) {
                    if (fetchError.name === 'AbortError') {
                        throw new Error("Git 操作超时（10分钟），请检查网络连接或仓库大小")
                    }
                    throw fetchError
                }

                // 保存版本信息到 localStorage
                    const now = new Date()
                    const versionData = {
                        datasetId: dataset.id,
                        version,
                        description,
                    publicLink: trimmedPublicLink,
                        uploadType: "link",
                    commitHash: commitHash, // 保存 commit hash，用于版本快照
                        createTime: now.toISOString(),
                        updateTime: now.toISOString(),
                    giteaRepo: dataset.giteaRepo, // 使用相同的 Gitea 仓库信息
                    }

                    const existingVersions = JSON.parse(
                        localStorage.getItem("datasetVersions") || "[]"
                    )
                    
                    // 检查是否已经有V1版本数据，如果没有，将数据集本身的文件信息作为V1保存
                    const hasV1 = existingVersions.some((v: any) => 
                        v.datasetId === dataset.id && v.version === "V1"
                    )
                    
                    if (!hasV1 && dataset.files && dataset.files.length > 0) {
                        // 创建V1版本数据
                        const v1VersionData = {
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
                    localStorage.setItem("datasetVersions", JSON.stringify(existingVersions))

                // 更新数据集信息：最新版本、更新时间（公共链接没有文件，数据量不变）
                    const storedDatasets = localStorage.getItem("datasets")
                    if (storedDatasets && dataset) {
                        try {
                            const datasets: Dataset[] = JSON.parse(storedDatasets)
                            const datasetIndex = datasets.findIndex((d) => d.id === dataset.id)
                            
                            if (datasetIndex !== -1) {
                            // 更新数据集信息
                            const now = new Date()
                                const formattedTime = formatDateTime(now)
                                
                                datasets[datasetIndex] = {
                                    ...datasets[datasetIndex],
                                latestVersion: version, // 使用用户输入的版本号
                                updateTime: formattedTime, // 使用当前时间
                                publicLink: datasets[datasetIndex].publicLink || trimmedPublicLink,
                                // 数据量保持不变（公共链接没有文件）
                                }
                                
                            // 保存更新后的数据集列表
                                localStorage.setItem("datasets", JSON.stringify(datasets))
                            
                            // 触发更新事件，让列表页面刷新
                                window.dispatchEvent(new Event("datasetsUpdated"))
                            }
                        } catch (error) {
                            console.error("更新数据集信息失败:", error)
                        }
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
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-gray-500">加载中...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-4xl mx-auto p-6 space-y-6">
                {/* 头部 */}
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleCancel}
                        className="h-9 w-9"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <h1 className="text-2xl font-bold">新建版本</h1>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* 版本号 */}
                    <Card>
                        <CardContent className="pt-6">
                            <FieldGroup>
                                <Field>
                                    <div className="flex items-center gap-2">
                                        <FieldLabel htmlFor="version">
                                            版本号
                                            <span className="text-red-500 ml-1">*</span>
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
                    <Card>
                        <CardContent className="pt-6">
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
                                        className="w-full min-h-[100px] px-3 py-2 text-sm border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        rows={4}
                                    />
                                    <div className="text-right text-xs text-gray-500 mt-1">
                                        {description.length}/{maxDescriptionLength}
                                    </div>
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {/* 用途与格式 */}
                    <Card>
                        <CardContent className="pt-6">
                            <FieldGroup>
                                <Field>
                                    <FieldLabel>
                                        用途与格式
                                        <span className="text-red-500 ml-1">*</span>
                                    </FieldLabel>
                                    <div className="text-sm text-gray-700 p-3 bg-gray-50 rounded border">
                                        {dataset?.dataFormat || "加载中..."}
                                    </div>
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {/* 文件上传 */}
                    <Card>
                        <CardContent className="pt-6">
                            <FieldGroup>
                                <Field>
                                    <FieldLabel>
                                        文件上传
                                        <span className="text-red-500 ml-1">*</span>
                                    </FieldLabel>
                                    
                                    {/* 上传方式选择 */}
                                    <div className="flex gap-3 mb-4">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setUploadType("local")
                                                setFileError("")
                                            }}
                                            className={`flex-1 px-4 py-2 border rounded-md text-sm transition-colors ${
                                                uploadType === "local"
                                                    ? "bg-blue-600 text-white border-blue-600"
                                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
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
                                            className={`flex-1 px-4 py-2 border rounded-md text-sm transition-colors ${
                                                uploadType === "link"
                                                    ? "bg-blue-600 text-white border-blue-600"
                                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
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
                                                {...({ webkitdirectory: "" } as any)}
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
                                                className={`
                                                    border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
                                                    transition-colors min-h-[200px] flex flex-col items-center justify-center
                                                    ${isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-gray-50 hover:bg-gray-100"}
                                                `}
                                            >
                                                <Cloud className="h-12 w-12 text-gray-400 mb-4" />
                                                <p className="text-sm text-gray-600 mb-2">
                                                    点击此处上传文件,可拖拽多个文件或文件夹到此处上传
                                                </p>
                                            </div>

                                            {/* 已选择的文件列表 */}
                                            {selectedFiles.length > 0 && (
                                                <div className="space-y-2">
                                                    {selectedFiles.map((file, index) => {
                                                        // 获取文件的相对路径（如果是文件夹上传）
                                                        const relativePath = (file as any).webkitRelativePath || file.name
                                                        const displayPath = relativePath !== file.name ? relativePath : file.name
                                                        
                                                        return (
                                                            <div
                                                                key={index}
                                                                className="flex items-center justify-between p-3 bg-gray-50 border rounded-md"
                                                            >
                                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="text-sm font-medium text-gray-900 truncate" title={displayPath}>
                                                                            {displayPath}
                                                                        </div>
                                                                        <div className="text-xs text-gray-500">
                                                                            {formatFileSize(file.size)}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveFile(index)}
                                                                    className="ml-2 p-1 hover:bg-gray-200 rounded"
                                                                >
                                                                    <X className="h-4 w-4 text-gray-500" />
                                                                </button>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            )}

                                            {/* 错误提示 */}
                                            {fileError && (
                                                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
                                                    <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                                                    <p className="text-sm text-red-700">{fileError}</p>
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
                                            <div className="text-sm text-gray-600">
                                                {dataset?.uploadType === "link" && dataset?.publicLink
                                                    ? `新建版本必须使用相同的公共链接。原始链接: ${dataset.publicLink}`
                                                    : "请输入可公开访问的数据集链接地址（Git 仓库链接）"}
                                            </div>
                                            {dataset?.uploadType === "link" && dataset?.publicLink && (
                                                <div className="text-sm text-blue-600 bg-blue-50 p-2 rounded">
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
                                        <span className="text-gray-600">
                                            {uploadType === "local" 
                                                ? `当前文件: ${currentUploadFile || "准备中..."}`
                                                : currentUploadFile || "准备中..."}
                                        </span>
                                        {uploadType === "local" && (
                                        <span className="text-gray-600 font-medium">
                                            {uploadedCount} / {selectedFiles.length}
                                        </span>
                                        )}
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                                        <div
                                            className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                                            style={{ width: `${uploadProgress}%` }}
                                        />
                                    </div>
                                    <div className="text-sm text-gray-500 text-center">
                                        进度: {uploadProgress}%
                                    </div>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* 底部按钮 */}
                    <div className="flex items-center gap-4 fixed right-252 bottom-3">
                        <Button
                            type="submit"
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={isUploading}
                        >
                            {isUploading ? "上传中..." : "新建"}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancel}
                            disabled={isUploading}
                        >
                            取消
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}
