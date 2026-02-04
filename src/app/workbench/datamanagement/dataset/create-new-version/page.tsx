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
    const [linkError, setLinkError] = useState("")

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
                    
                    // 如果是公共链接匹配的数据集，设置上传类型和链接
                    if (foundDataset.uploadType === "link" && foundDataset.giteaRepo) {
                        setUploadType("link")
                        // 使用原始链接（从 giteaRepo 中获取或使用 cloneUrl）
                        setPublicLink(foundDataset.giteaRepo.cloneUrl || "")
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
            if (!publicLink.trim()) {
                setLinkError("请输入公共链接地址")
                return
            }
            
            // 确保链接以 .git 结尾
            let normalizedLink = publicLink.trim()
            if (!normalizedLink.endsWith(".git")) {
                normalizedLink = normalizedLink.replace(/\/$/, "") + ".git"
                setPublicLink(normalizedLink)
            }
            
            // 如果是公共链接匹配的数据集，验证链接是否一致
            if (dataset.uploadType === "link" && dataset.giteaRepo) {
                // 标准化链接进行比较（移除 .git 后缀，统一格式）
                const normalizeLink = (link: string) => {
                    return link.trim().replace(/\.git$/, "").replace(/\/$/, "")
                }
                
                const originalLink = normalizeLink(dataset.giteaRepo.cloneUrl || "")
                const newLink = normalizeLink(normalizedLink)
                
                if (originalLink !== newLink) {
                    setLinkError(`链接不一致！新建版本必须使用与原始版本相同的链接。\n原始链接: ${dataset.giteaRepo.cloneUrl}\n当前链接: ${normalizedLink}`)
                    return
                }
            } else if (dataset.uploadType === "local") {
                // 如果原始数据集是本地上传的，不能使用公共链接匹配创建新版本
                setLinkError("原始数据集是本地上传的，新建版本不能使用公共链接匹配。请使用本地上传方式。")
                return
            }
            
            setLinkError("")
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
                
                // 检查是否已经存在相同版本号的版本
                const existingVersionIndex = existingVersions.findIndex((v: any) => 
                    v.datasetId === dataset.id && v.version === version
                )
                
                if (existingVersionIndex !== -1) {
                    // 如果已存在，更新现有版本而不是创建新版本
                    existingVersions[existingVersionIndex] = versionData
                    console.log(`版本 ${version} 已存在，更新现有版本`)
                } else {
                    // 如果不存在，添加新版本
                    existingVersions.push(versionData)
                    console.log(`创建新版本 ${version}`)
                }
                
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
                // 处理公共链接：在原有 Gitea 仓库基础上进行提交
                if (!dataset.giteaRepo) {
                    alert("数据集没有关联的 Gitea 仓库信息")
                    return
                }
                
                setIsUploading(true)
                setUploadProgress(0)
                setCurrentUploadFile("正在处理公共链接...")
                
                try {
                    const { giteaService } = await import("@/src/services/gitea")
                    
                    // 确保链接以 .git 结尾
                    let normalizedLink = publicLink.trim()
                    if (!normalizedLink.endsWith(".git")) {
                        normalizedLink = normalizedLink.replace(/\/$/, "") + ".git"
                    }
                    
                    // 检查是否是 Git 仓库链接
                    const isGitRepo = giteaService.isGitRepositoryUrl(normalizedLink)
                    
                    if (isGitRepo) {
                        // Git 仓库链接：验证是否与原有仓库一致
                        const normalizeLink = (link: string) => {
                            return link.trim().replace(/\.git$/, "").replace(/\/$/, "")
                        }
                        
                        const originalLink = normalizeLink(dataset.giteaRepo.cloneUrl || "")
                        const newLink = normalizeLink(normalizedLink)
                        
                        if (originalLink !== newLink) {
                            throw new Error("链接不一致！新建版本必须使用与原始版本相同的 Git 仓库链接。")
                        }
                        
                        // 链接一致，不需要做任何操作，只需要记录版本信息
                        // 因为 Git 仓库的更新是通过 Git 提交完成的，这里只是记录版本信息
                        setUploadProgress(100)
                        setCurrentUploadFile("版本信息已记录")
                    } else {
                        // 文件链接：下载文件并提交到 Gitea 仓库
                        setUploadProgress(10)
                        setCurrentUploadFile("正在下载文件...")
                        
                        // 从公共链接下载文件
                        const fileBlob = await giteaService.downloadFileFromUrl(normalizedLink)
                        
                        // 从 URL 中提取文件名
                        let fileName: string
                        try {
                            const urlObj = new URL(normalizedLink)
                            fileName = urlObj.pathname.split("/").pop() || `file-${Date.now()}`
                            fileName = fileName.split("?")[0]
                        } catch {
                            fileName = `file-${Date.now()}`
                        }
                        
                        setUploadProgress(30)
                        setCurrentUploadFile(`正在提交文件到 Gitea 仓库: ${fileName}...`)
                        
                        // 上传文件到 Gitea 仓库（作为新提交）
                        const result = await giteaService.uploadFileWithLFS(
                            dataset.giteaRepo.owner,
                            dataset.giteaRepo.repo,
                            fileName,
                            fileBlob,
                            `Add new version ${version}: ${description || fileName}`,
                            "main" // 默认使用 main 分支
                        )
                        
                        setUploadProgress(100)
                        setCurrentUploadFile("提交完成")
                        
                        console.log("文件已提交到 Gitea 仓库:", result)
                    }
                    
                    // 保存版本信息
                    const now = new Date()
                    const versionData = {
                        datasetId: dataset.id,
                        version,
                        description,
                        uploadType: "link",
                        createTime: now.toISOString(),
                        updateTime: now.toISOString(),
                        giteaRepo: dataset.giteaRepo, // 使用原有的 Gitea 仓库信息
                    }

                    const existingVersions = JSON.parse(
                        localStorage.getItem("datasetVersions") || "[]"
                    )
                    
                    // 检查是否已经存在相同版本号的版本
                    const existingVersionIndex = existingVersions.findIndex((v: any) => 
                        v.datasetId === dataset.id && v.version === version
                    )
                    
                    if (existingVersionIndex !== -1) {
                        // 如果已存在，更新现有版本而不是创建新版本
                        existingVersions[existingVersionIndex] = versionData
                        console.log(`版本 ${version} 已存在，更新现有版本`)
                    } else {
                        // 如果不存在，添加新版本
                        existingVersions.push(versionData)
                        console.log(`创建新版本 ${version}`)
                    }
                    
                    localStorage.setItem("datasetVersions", JSON.stringify(existingVersions))

                    // 更新数据集信息：最新版本、更新时间
                    const storedDatasets = localStorage.getItem("datasets")
                    if (storedDatasets && dataset) {
                        try {
                            const datasets: Dataset[] = JSON.parse(storedDatasets)
                            const datasetIndex = datasets.findIndex((d) => d.id === dataset.id)
                            
                            if (datasetIndex !== -1) {
                                const now = new Date()
                                const formattedTime = formatDateTime(now)
                                
                                datasets[datasetIndex] = {
                                    ...datasets[datasetIndex],
                                    latestVersion: version,
                                    updateTime: formattedTime,
                                }
                                
                                localStorage.setItem("datasets", JSON.stringify(datasets))
                                window.dispatchEvent(new Event("datasetsUpdated"))
                            }
                        } catch (error) {
                            console.error("更新数据集信息失败:", error)
                        }
                    }
                } catch (error) {
                    console.error("处理公共链接失败:", error)
                    throw error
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
                                                if (dataset?.uploadType === "link") {
                                                    setLinkError("原始数据集使用公共链接匹配，新建版本必须使用相同的链接方式")
                                                    return
                                                }
                                                setUploadType("local")
                                                setFileError("")
                                                setLinkError("")
                                            }}
                                            disabled={dataset?.uploadType === "link"}
                                            className={`flex-1 px-4 py-2 border rounded-md text-sm transition-colors ${
                                                uploadType === "local"
                                                    ? "bg-blue-600 text-white border-blue-600"
                                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                            } ${dataset?.uploadType === "link" ? "opacity-50 cursor-not-allowed" : ""}`}
                                        >
                                            上传数据集
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (dataset?.uploadType === "local") {
                                                    setLinkError("原始数据集使用本地上传，新建版本必须使用本地上传方式")
                                                    return
                                                }
                                                setUploadType("link")
                                                setFileError("")
                                                setLinkError("")
                                            }}
                                            disabled={dataset?.uploadType === "local"}
                                            className={`flex-1 px-4 py-2 border rounded-md text-sm transition-colors ${
                                                uploadType === "link"
                                                    ? "bg-blue-600 text-white border-blue-600"
                                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                            } ${dataset?.uploadType === "local" ? "opacity-50 cursor-not-allowed" : ""}`}
                                        >
                                            公共链接匹配
                                        </button>
                                    </div>
                                    {dataset?.uploadType === "link" && (
                                        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                                            <div className="text-sm text-yellow-800">
                                                原始数据集使用公共链接匹配，新建版本必须使用相同的链接方式
                                            </div>
                                        </div>
                                    )}
                                    {dataset?.uploadType === "local" && (
                                        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                                            <div className="text-sm text-yellow-800">
                                                原始数据集使用本地上传，新建版本必须使用本地上传方式
                                            </div>
                                        </div>
                                    )}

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
                                            {dataset.uploadType === "link" && dataset.giteaRepo && (
                                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                                                    <div className="text-sm text-blue-800 font-medium mb-1">
                                                        提示：新建版本必须使用与原始版本相同的链接
                                                    </div>
                                                    <div className="text-xs text-blue-600">
                                                        原始链接: {dataset.giteaRepo.cloneUrl}
                                                    </div>
                                                </div>
                                            )}
                                            <Input
                                                placeholder="请输入公共链接地址（必须以.git结尾，如：https://example.com/repo.git）"
                                                value={publicLink}
                                                onChange={(e) => {
                                                    let value = e.target.value.trim()
                                                    // 如果用户输入了链接但没有 .git 后缀，自动添加
                                                    if (value && !value.endsWith(".git") && !value.endsWith("/")) {
                                                        // 检查是否是有效的 URL
                                                        try {
                                                            new URL(value)
                                                            // 是有效 URL，添加 .git
                                                            value = value.replace(/\/$/, "") + ".git"
                                                        } catch {
                                                            // 不是有效 URL，可能是部分输入，不自动添加
                                                        }
                                                    }
                                                    setPublicLink(value)
                                                    setLinkError("")
                                                }}
                                                onBlur={(e) => {
                                                    // 失去焦点时，确保链接以 .git 结尾
                                                    let value = e.target.value.trim()
                                                    if (value && !value.endsWith(".git")) {
                                                        try {
                                                            new URL(value)
                                                            value = value.replace(/\/$/, "") + ".git"
                                                            setPublicLink(value)
                                                        } catch {
                                                            // 不是有效 URL，不处理
                                                        }
                                                    }
                                                }}
                                                disabled={dataset?.uploadType === "link" && dataset?.giteaRepo ? true : false}
                                            />
                                            {dataset?.uploadType === "link" && dataset?.giteaRepo && (
                                                <div className="text-sm text-gray-500">
                                                    链接已自动填充，必须与原始版本保持一致
                                                </div>
                                            )}
                                            {!dataset?.giteaRepo && (
                                                <div className="text-sm text-gray-600">
                                                    请输入可公开访问的数据集链接地址
                                                </div>
                                            )}
                                            {linkError && (
                                                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
                                                    <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                                                    <p className="text-sm text-red-700 whitespace-pre-line">{linkError}</p>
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
                                    {uploadType === "local" ? "上传文件" : "处理公共链接"}
                                </DialogTitle>
                                <DialogDescription>
                                    {uploadType === "local" 
                                        ? "正在上传文件到 S3 对象存储，请稍候..."
                                        : "正在处理公共链接并提交到 Gitea 仓库，请稍候..."
                                    }
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600">
                                            {uploadType === "local" 
                                                ? `当前文件: ${currentUploadFile || "准备中..."}`
                                                : currentUploadFile || "准备中..."
                                            }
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
