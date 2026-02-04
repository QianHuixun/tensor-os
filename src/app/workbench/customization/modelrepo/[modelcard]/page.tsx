"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import SimpleCard from "@/src/components/simple-card"
import { Folder, File, ChevronRight, ChevronDown, Code, Image, Archive, FileText, Info, Loader2, ChevronDown as ChevronDownIcon, GitBranch, GitCommit } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import ReactMarkdown from "react-markdown"
import rehypeHighlight from "rehype-highlight"
import rehypeRaw from "rehype-raw"
import { FileNode, FileItem, Model } from "@/src/types"

type TabType = "introduction" | "files"




export default function ModelCardPage() {
    const params = useParams()
    const modelId = params.modelcard as string
    const [activeTab, setActiveTab] = useState<TabType>("introduction")
    const [model, setModel] = useState<Model | null>(null)
    const [fileTree, setFileTree] = useState<FileNode[]>([])
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
    const [fileList, setFileList] = useState<FileItem[]>([])
    const [selectedFile, setSelectedFile] = useState<FileItem | null>(null)
    const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false)
    const [fileContent, setFileContent] = useState<string | null>(null)
    const [isLoadingContent, setIsLoadingContent] = useState(false)
    const [contentError, setContentError] = useState<string | null>(null)
    const [readmeContent, setReadmeContent] = useState<string | null>(null)
    const [isLoadingReadme, setIsLoadingReadme] = useState(false)
    
    // Gitea 相关状态
    const [branches, setBranches] = useState<Array<{ name: string }>>([])
    const [selectedBranch, setSelectedBranch] = useState<string>("main")
    const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false)
    const [commitCount, setCommitCount] = useState<number>(0)
    const [isLoadingCommits, setIsLoadingCommits] = useState(false)
    const [commits, setCommits] = useState<Array<{
        id: string
        message: string
        author: { name: string; username: string; date: string }
        timestamp: string
    }>>([])
    const [isCommitsDialogOpen, setIsCommitsDialogOpen] = useState(false)

    // 构建文件树结构
    const buildFileTree = (modelData: Model) => {
        const tree: FileNode[] = []
        
        // 如果是文件夹上传模式，使用 files 数组构建树
        if (modelData.uploadMode === "folder" && modelData.files && modelData.files.length > 0) {
            // 创建一个路径到节点的映射
            const pathMap = new Map<string, FileNode>()
            
            modelData.files.forEach(file => {
                const pathParts = file.filePath.split('/')
                let currentPath = ''
                
                pathParts.forEach((part, index) => {
                    const isFile = index === pathParts.length - 1
                    currentPath = currentPath ? `${currentPath}/${part}` : part
                    
                    if (!pathMap.has(currentPath)) {
                        const parentPath = currentPath.substring(0, currentPath.lastIndexOf('/'))
                        const parentNode = parentPath ? pathMap.get(parentPath) : null
                        const targetLevel = parentNode ? parentNode.children! : tree
                        
                        const node: FileNode = {
                            name: part,
                            path: currentPath,
                            type: isFile ? "file" : "folder",
                            size: isFile ? file.fileSize : undefined,
                            children: isFile ? undefined : []
                        }
                        
                        targetLevel.push(node)
                        pathMap.set(currentPath, node)
                    }
                })
            })
        } else if (modelData.fileKey) {
            // 单个文件或从 fileKey 解析路径
            const paths = modelData.fileKey.split('/')
            let currentLevel = tree
            
            paths.forEach((segment, index) => {
                const isFile = index === paths.length - 1
                const path = paths.slice(0, index + 1).join('/')
                
                let node = currentLevel.find(n => n.name === segment && n.path === path)
                
                if (!node) {
                    node = {
                        name: segment,
                        path: path,
                        type: isFile ? "file" : "folder",
                        size: isFile ? modelData.fileSize : undefined,
                        children: isFile ? undefined : []
                    }
                    currentLevel.push(node)
                }
                
                if (node.children) {
                    currentLevel = node.children
                }
            })
        } else if (modelData.fileName) {
            // 如果没有路径信息，只显示文件名
            tree.push({
                name: modelData.fileName,
                path: modelData.fileName,
                type: "file",
                size: modelData.fileSize
            })
        }
        
        setFileTree(tree)
        // 默认展开所有文件夹
        const allFolders = new Set<string>()
        const collectFolders = (nodes: FileNode[]) => {
            nodes.forEach(node => {
                if (node.type === "folder" && node.children) {
                    allFolders.add(node.path)
                    collectFolders(node.children)
                }
            })
        }
        collectFolders(tree)
        setExpandedFolders(allFolders)
    }

    // 从模型数据中获取文件列表
    const getFileList = (modelData: Model): FileItem[] => {
        const files: FileItem[] = []
        
        if (modelData.uploadMode === "folder" && modelData.files) {
            // 文件夹上传，使用 files 数组
            files.push(...modelData.files)
        } else if (modelData.fileUrl && modelData.fileKey) {
            // 单个文件上传
            files.push({
                fileName: modelData.fileName,
                filePath: modelData.fileName,
                fileSize: modelData.fileSize,
                fileUrl: modelData.fileUrl,
                fileKey: modelData.fileKey
            })
        }
        
        return files
    }

    // 根据文件扩展名获取文件图标
    const getFileIcon = (fileName: string) => {
        const ext = fileName.split('.').pop()?.toLowerCase()
        switch (ext) {
            case 'json':
            case 'yaml':
            case 'yml':
            case 'toml':
            case 'py':
            case 'js':
            case 'ts':
            case 'jsx':
            case 'tsx':
            case 'html':
            case 'css':
            case 'xml':
            case 'jinja':
                return <Code className="h-5 w-5 text-blue-500" />
            case 'png':
            case 'jpg':
            case 'jpeg':
            case 'gif':
            case 'svg':
            case 'webp':
                return <Image className="h-5 w-5 text-green-500" />
            case 'zip':
            case 'tar':
            case 'gz':
            case 'rar':
            case '7z':
                return <Archive className="h-5 w-5 text-purple-500" />
            case 'md':
            case 'txt':
            case 'readme':
                return <FileText className="h-5 w-5 text-orange-500" />
            case 'safetensors':
            case 'bin':
            case 'pt':
            case 'pth':
                return <File className="h-5 w-5 text-indigo-500" />
            default:
                return <File className="h-5 w-5 text-gray-400" />
        }
    }


    // 加载README.md文件内容
    const loadReadmeContent = async (fileKey: string, modelData: Model) => {
        setIsLoadingReadme(true)
        try {
            // 如果是公共链接匹配的模型，从 Gitea 读取
            if (modelData.uploadType === "link" && modelData.giteaRepo) {
                const { giteaService } = await import("@/src/services/gitea")
                try {
                    // 尝试读取 README.md
                    const content = await giteaService.getFileContent(
                        modelData.giteaRepo.owner,
                        modelData.giteaRepo.repo,
                        "README.md"
                    )
                    setReadmeContent(content)
                } catch (error) {
                    // 如果 README.md 不存在，尝试 README
                    try {
                        const content = await giteaService.getFileContent(
                            modelData.giteaRepo.owner,
                            modelData.giteaRepo.repo,
                            "README"
                        )
                        setReadmeContent(content)
                    } catch {
                        console.error("Failed to load README from Gitea:", error)
                        setReadmeContent(null)
                    }
                }
            } else {
                // 本地上传的模型，从 S3 读取
                const storageConfig = getStorageConfig()
                const s3Provider = new S3Provider(storageConfig)
                const content = await s3Provider.getFileContentByKey(fileKey)
                setReadmeContent(content)
            }
        } catch (error) {
            console.error("Failed to load README content:", error)
            setReadmeContent(null)
        } finally {
            setIsLoadingReadme(false)
        }
    }

    // 从 Gitea 加载文件列表
    const loadFilesFromGitea = async (owner: string, repo: string, branch?: string) => {
        try {
            const branchToUse = branch || selectedBranch
            console.log("加载 Gitea 文件列表:", { owner, repo, branch: branchToUse })
            const { giteaService } = await import("@/src/services/gitea")
            const files = await giteaService.getRepositoryFiles(owner, repo, branchToUse)
            console.log("获取到的文件列表:", files.length, "个文件")
            setFileList(files)
            
            // 构建文件树
            const tree: FileNode[] = []
            const pathMap = new Map<string, FileNode>()
            
            files.forEach(file => {
                const pathParts = file.filePath.split('/')
                let currentPath = ''
                
                pathParts.forEach((part, index) => {
                    const isFile = index === pathParts.length - 1
                    currentPath = currentPath ? `${currentPath}/${part}` : part
                    
                    if (!pathMap.has(currentPath)) {
                        const parentPath = currentPath.substring(0, currentPath.lastIndexOf('/'))
                        const parentNode = parentPath ? pathMap.get(parentPath) : null
                        const targetLevel = parentNode ? parentNode.children! : tree
                        
                        const node: FileNode = {
                            name: part,
                            path: currentPath,
                            type: isFile ? "file" : "folder",
                            size: isFile ? file.fileSize : undefined,
                            children: isFile ? undefined : []
                        }
                        
                        targetLevel.push(node)
                        pathMap.set(currentPath, node)
                    }
                })
            })
            
            setFileTree(tree)
            
            // 默认展开所有文件夹
            const allFolders = new Set<string>()
            const collectFolders = (nodes: FileNode[]) => {
                nodes.forEach(node => {
                    if (node.type === "folder" && node.children) {
                        allFolders.add(node.path)
                        collectFolders(node.children)
                    }
                })
            }
            collectFolders(tree)
            setExpandedFolders(allFolders)
        } catch (error) {
            console.error("Failed to load files from Gitea:", error)
            setFileList([])
            setFileTree([])
        }
    }

    // 加载模型数据
    useEffect(() => {
        const loadModelData = async () => {
            const storedModels = localStorage.getItem("modelRepo")
            if (storedModels) {
                try {
                    const models: Model[] = JSON.parse(storedModels)
                    const foundModel = models.find((m) => m.id === modelId)
                    if (foundModel) {
                        setModel(foundModel)
                        
                        // 如果是公共链接匹配的模型，从 Gitea 读取文件
                        if (foundModel.uploadType === "link" && foundModel.giteaRepo) {
                            // 加载分支列表
                            const { giteaService } = await import("@/src/services/gitea")
                            try {
                                const branchList = await giteaService.getBranches(
                                    foundModel.giteaRepo.owner,
                                    foundModel.giteaRepo.repo
                                )
                                setBranches(branchList.map(b => ({ name: b.name })))
                                
                                // 设置默认分支（优先使用 main，否则使用第一个分支）
                                const defaultBranch = branchList.find(b => b.name === "main")?.name || branchList[0]?.name || "main"
                                setSelectedBranch(defaultBranch)
                                
                                // 加载提交总数
                                const count = await giteaService.getCommitCount(
                                    foundModel.giteaRepo.owner,
                                    foundModel.giteaRepo.repo,
                                    defaultBranch
                                )
                                setCommitCount(count)
                                
                                // 使用 defaultBranch 加载文件（因为 setSelectedBranch 是异步的）
                                await loadFilesFromGitea(foundModel.giteaRepo.owner, foundModel.giteaRepo.repo, defaultBranch)
                            } catch (error) {
                                console.error("加载分支列表失败:", error)
                                // 使用默认分支
                                const fallbackBranch = "main"
                                setSelectedBranch(fallbackBranch)
                                await loadFilesFromGitea(foundModel.giteaRepo.owner, foundModel.giteaRepo.repo, fallbackBranch)
                            }
                            
                            // 尝试加载 README.md
                            try {
                                const { giteaService } = await import("@/src/services/gitea")
                                const content = await giteaService.getFileContent(
                                    foundModel.giteaRepo.owner,
                                    foundModel.giteaRepo.repo,
                                    "README.md"
                                )
                                setReadmeContent(content)
                            } catch {
                                // 如果 README.md 不存在，尝试 README
                                try {
                                    const { giteaService } = await import("@/src/services/gitea")
                                    const content = await giteaService.getFileContent(
                                        foundModel.giteaRepo.owner,
                                        foundModel.giteaRepo.repo,
                                        "README"
                                    )
                                    setReadmeContent(content)
                                } catch {
                                    // README 不存在，保持 null
                                }
                            }
                        } else {
                            // 本地上传的模型，使用原有逻辑
                            buildFileTree(foundModel)
                            const files = getFileList(foundModel)
                            setFileList(files)
                            
                            // 查找README.md文件（不区分大小写）
                            const readmeFile = files.find(file => {
                                const fileName = file.fileName.toLowerCase()
                                return fileName === 'readme.md' || 
                                       fileName.endsWith('/readme.md') ||
                                       fileName === 'readme' ||
                                       fileName.endsWith('/readme')
                            })
                            
                            if (readmeFile) {
                                loadReadmeContent(readmeFile.fileKey, foundModel)
                            }
                        }
                    }
                } catch (error) {
                    console.error("Failed to parse models:", error)
                }
            }
        }
        
        loadModelData()
    }, [modelId])

    // 切换文件夹展开/收起
    const toggleFolder = (path: string) => {
        setExpandedFolders(prev => {
            const newSet = new Set(prev)
            if (newSet.has(path)) {
                newSet.delete(path)
            } else {
                newSet.add(path)
            }
            return newSet
        })
    }

    // 格式化文件大小
    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return "0 Bytes"
        const k = 1024
        const sizes = ["Bytes", "KB", "MB", "GB"]
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i]
    }

    // 格式化提交时间
    const formatCommitTime = (timestamp: string) => {
        try {
            const date = new Date(timestamp)
            return date.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            })
        } catch {
            return timestamp
        }
    }

    // 截断提交信息
    const truncateCommitMessage = (message: string, maxLength: number = 100) => {
        if (message.length <= maxLength) return message
        return message.substring(0, maxLength) + "..."
    }

    // 打开文件详情对话框
    const handleOpenDetail = (file: FileItem) => {
        setSelectedFile(file)
        setIsDetailDialogOpen(true)
        setFileContent(null)
        setContentError(null)
        
        // 如果文件大小小于5MB，尝试加载文件内容
        // 图片文件直接使用URL，不需要加载内容
        // 文本文件需要加载内容进行预览
        const maxPreviewSize = 5 * 1024 * 1024 // 5MB
        if (file.fileSize < maxPreviewSize && !isImageFile(file.fileName)) {
            // 对于文本文件，尝试加载内容
            if (isTextFile(file.fileName)) {
                loadFileContent(file.fileKey, file.fileUrl)
            }
        }
    }

    // 加载文件内容
    const loadFileContent = async (fileKey: string, fileUrl: string) => {
        setIsLoadingContent(true)
        setContentError(null)
        
        try {
            // 如果是公共链接匹配的模型，从 Gitea 读取
            if (model && model.uploadType === "link" && model.giteaRepo) {
                const { giteaService } = await import("@/src/services/gitea")
                const content = await giteaService.getFileContent(
                    model.giteaRepo.owner,
                    model.giteaRepo.repo,
                    fileKey // fileKey 在 Gitea 模式下就是文件路径
                )
                setFileContent(content)
            } else {
                // 本地上传的模型，从 S3 读取
                const storageConfig = getStorageConfig()
                const s3Provider = new S3Provider(storageConfig)
                const content = await s3Provider.getFileContentByKey(fileKey)
                setFileContent(content)
            }
        } catch (error) {
            console.error("Failed to load file content:", error)
            const errorMessage = error instanceof Error ? error.message : "加载文件内容失败"
            setContentError(errorMessage)
            // 如果是403错误，提供更友好的提示
            if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
                setContentError('无法读取文件：权限不足，请检查文件访问权限')
            } else if (errorMessage.includes('CORS') || errorMessage.includes('Failed to fetch')) {
                setContentError('无法读取文件：可能是跨域问题或文件不可访问')
            } else if (errorMessage.includes('目录')) {
                setContentError('无法读取文件：选择的路径是一个目录，不是文件')
            }
        } finally {
            setIsLoadingContent(false)
        }
    }

    // 判断文件是否可以预览
    const canPreview = (fileSize: number) => {
        const maxPreviewSize = 5 * 1024 * 1024 // 5MB
        return fileSize < maxPreviewSize
    }

    // 判断是否为图片文件
    const isImageFile = (fileName: string) => {
        const ext = fileName.split('.').pop()?.toLowerCase()
        return ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext || '')
    }

    // 判断是否为文本文件
    const isTextFile = (fileName: string) => {
        const name = fileName.toLowerCase()
        const ext = fileName.split('.').pop()?.toLowerCase()
        
        // 包含常见文本文件扩展名
        const textExtensions = ['txt', 'md', 'json', 'yaml', 'yml', 'xml', 'html', 'css', 'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp', 'c', 'h', 'sh', 'bash', 'zsh', 'fish', 'ps1', 'bat', 'cmd', 'ini', 'conf', 'config', 'toml', 'properties', 'env', 'gitignore', 'gitattributes', 'editorconfig', 'dockerfile', 'makefile', 'cmake', 'gradle', 'maven', 'pom', 'lock', 'log', 'csv', 'tsv', 'diff', 'patch']
        
        // 检查扩展名
        if (ext && textExtensions.includes(ext)) {
            return true
        }
        
        // 检查特殊文件名（包括以点开头的配置文件）
        const textFileNames = ['.gitignore', '.gitattributes', '.editorconfig', 'dockerfile', 'makefile', 'readme', 'license', 'changelog', 'authors', 'contributors']
        if (textFileNames.some(tf => name === tf || name.endsWith(tf) || name.includes(`/${tf}`))) {
            return true
        }
        
        // 检查是否以点开头的配置文件（无扩展名）
        if (name.startsWith('.') && name.split('.').length === 2) {
            return true
        }
        
        return false
    }

    // 加载提交记录
    const loadCommits = async () => {
        if (!model || !model.giteaRepo) return
        
        setIsLoadingCommits(true)
        try {
            const { giteaService } = await import("@/src/services/gitea")
            console.log("加载提交记录:", {
                owner: model.giteaRepo.owner,
                repo: model.giteaRepo.repo,
                branch: selectedBranch
            })
            
            const commitList = await giteaService.getCommitHistory(
                model.giteaRepo.owner,
                model.giteaRepo.repo,
                selectedBranch,
                1,
                100
            )
            
            console.log("获取到的提交记录:", commitList)
            
            if (!Array.isArray(commitList)) {
                console.error("提交记录不是数组:", commitList)
                setCommits([])
                return
            }
            
            const formattedCommits = commitList.map((commit: any) => {
                // 处理不同的数据结构
                const author = commit.author || commit.committer || {}
                return {
                    id: commit.id || commit.sha || "",
                    message: commit.message || commit.commit?.message || "",
                    author: {
                        name: author.name || commit.commit?.author?.name || "未知",
                        username: author.username || commit.commit?.author?.username || author.login || "未知",
                        date: author.date || commit.commit?.author?.date || commit.timestamp || ""
                    },
                    timestamp: commit.timestamp || commit.commit?.author?.date || new Date().toISOString()
                }
            })
            
            console.log("格式化后的提交记录:", formattedCommits)
            setCommits(formattedCommits)
        } catch (error) {
            console.error("加载提交记录失败:", error)
            if (error instanceof Error) {
                console.error("错误详情:", error.message)
                console.error("错误堆栈:", error.stack)
            }
            setCommits([])
        } finally {
            setIsLoadingCommits(false)
        }
    }

    // 切换分支
    const handleBranchChange = async (branch: string) => {
        setSelectedBranch(branch)
        setIsBranchDropdownOpen(false)
        
        if (model && model.giteaRepo) {
            // 重新加载文件列表
            await loadFilesFromGitea(model.giteaRepo.owner, model.giteaRepo.repo, branch)
            
            // 重新加载 README
            try {
                const { giteaService } = await import("@/src/services/gitea")
                const content = await giteaService.getFileContent(
                    model.giteaRepo.owner,
                    model.giteaRepo.repo,
                    "README.md",
                    branch
                )
                setReadmeContent(content)
            } catch {
                try {
                    const { giteaService } = await import("@/src/services/gitea")
                    const content = await giteaService.getFileContent(
                        model.giteaRepo.owner,
                        model.giteaRepo.repo,
                        "README",
                        branch
                    )
                    setReadmeContent(content)
                } catch {
                    setReadmeContent(null)
                }
            }
            
            // 更新提交总数
            try {
                const { giteaService } = await import("@/src/services/gitea")
                const count = await giteaService.getCommitCount(
                    model.giteaRepo.owner,
                    model.giteaRepo.repo,
                    branch
                )
                setCommitCount(count)
            } catch (error) {
                console.error("获取提交总数失败:", error)
            }
        }
    }

    // 打开提交记录对话框
    const handleOpenCommitsDialog = async () => {
        setIsCommitsDialogOpen(true)
        if (commits.length === 0) {
            await loadCommits()
        }
    }

    // 渲染文件树节点
    const renderFileNode = (node: FileNode, level: number = 0) => {
        const isExpanded = expandedFolders.has(node.path)
        const hasChildren = node.children && node.children.length > 0

        return (
            <div key={node.path} className="select-none">
                <div
                    className={`flex items-center gap-2 py-1 px-2 hover:bg-gray-50 rounded cursor-pointer ${
                        node.type === "folder" ? "font-medium" : ""
                    }`}
                    style={{ paddingLeft: `${level * 20 + 8}px` }}
                    onClick={() => node.type === "folder" && toggleFolder(node.path)}
                >
                    {node.type === "folder" ? (
                        <>
                            {hasChildren ? (
                                isExpanded ? (
                                    <ChevronDown className="h-4 w-4 text-gray-500" />
                                ) : (
                                    <ChevronRight className="h-4 w-4 text-gray-500" />
                                )
                            ) : (
                                <div className="w-4 h-4" />
                            )}
                            <Folder className="h-4 w-4 text-blue-500" />
                            <span className="text-sm">{node.name}</span>
                        </>
                    ) : (
                        <>
                            <div className="w-4 h-4" />
                            <File className="h-4 w-4 text-gray-400" />
                            <span className="text-sm text-gray-700">{node.name}</span>
                            {node.size !== undefined && (
                                <span className="text-xs text-gray-500 ml-auto">
                                    {formatFileSize(node.size)}
                                </span>
                            )}
                        </>
                    )}
                </div>
                {node.type === "folder" && hasChildren && isExpanded && (
                    <div>
                        {node.children!.map(child => renderFileNode(child, level + 1))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="flex flex-col">
            <div className="bg-card-background">
                <SimpleCard 
                    modelName={model?.name || "模型名称"} 
                    createTime={model ? new Date(model.createdAt).toLocaleString() : "2026-01-27 10:00:00"} 
                />
            </div>
            
            <div className="w-full h-20 rounded-md flex items-center gap-10">
                <button
                    onClick={() => setActiveTab("introduction")}
                    className={`text-lg font-medium w-25 h-10 text-center px-2 transition-colors ${
                        activeTab === "introduction"
                            ? "text-blue-600 border-b-2 border-blue-600"
                            : "text-gray-600 hover:text-gray-900"
                    }`}
                >
                    模型介绍
                </button>
                <button
                    onClick={() => setActiveTab("files")}
                    className={`text-lg font-medium w-25 h-10 text-center px-2 transition-colors ${
                        activeTab === "files"
                            ? "text-blue-600 border-b-2 border-blue-600"
                            : "text-gray-600 hover:text-gray-900"
                    }`}
                >
                    模型文件
                </button>
            </div>

            {/* Gitea 仓库信息栏（仅公共链接匹配的模型显示） */}
            {model && model.uploadType === "link" && model.giteaRepo && (
                <div className="w-full px-2 py-3 bg-white flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {/* 分支选择下拉菜单 */}
                        <div className="relative">
                            <button
                                onClick={() => setIsBranchDropdownOpen(!isBranchDropdownOpen)}
                                className="flex items-center gap-2 px-3 py-1.5 border rounded-md bg-white hover:bg-gray-50 text-sm font-medium"
                            >
                                <GitBranch className="h-4 w-4 text-gray-500" />
                                <span>{selectedBranch}</span>
                                <ChevronDownIcon className="h-4 w-4 text-gray-500" />
                            </button>
                            
                            {isBranchDropdownOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-10"
                                        onClick={() => setIsBranchDropdownOpen(false)}
                                    />
                                    <div className="absolute top-full left-0 mt-1 bg-white border rounded-md shadow-lg z-20 min-w-[200px] max-h-60 overflow-y-auto">
                                        {branches.map((branch) => (
                                            <button
                                                key={branch.name}
                                                onClick={() => handleBranchChange(branch.name)}
                                                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                                                    selectedBranch === branch.name ? "bg-blue-50 text-blue-600" : ""
                                                }`}
                                            >
                                                {branch.name}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                    
                    {/* 提交记录按钮 */}
                    <button
                        onClick={handleOpenCommitsDialog}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                    >
                        <GitCommit className="h-4 w-4" />
                        <span>{commitCount}条提交</span>
                    </button>
                </div>
            )}

            <div className="w-full rounded-md mt-4">
                {activeTab === "introduction" && (
                    <div className="space-y-6">
                        {isLoadingReadme ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                                <span className="ml-2 text-sm text-gray-500">加载中...</span>
                            </div>
                        ) : readmeContent ? (
                            <div className="border rounded-lg bg-white p-6">
                                <div className="prose prose-sm max-w-none">
                                    <ReactMarkdown
                                        rehypePlugins={[rehypeRaw, rehypeHighlight]}
                                        components={{
                                            // 自定义代码块样式
                                            code: ({ node, inline, className, children, ...props }: any) => {
                                                const match = /language-(\w+)/.exec(className || '')
                                                return !inline && match ? (
                                                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto my-4">
                                                        <code className={className} {...props} style={{ backgroundColor: 'transparent' }}>
                                                            {children}
                                                        </code>
                                                    </pre>
                                                ) : (
                                                    <code className="bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                                                        {children}
                                                    </code>
                                                )
                                            },
                                            // 自定义标题样式
                                            h1: ({ children }: any) => (
                                                <h1 className="text-2xl font-bold mt-6 mb-4 text-gray-900">{children}</h1>
                                            ),
                                            h2: ({ children }: any) => (
                                                <h2 className="text-xl font-bold mt-5 mb-3 text-gray-900">{children}</h2>
                                            ),
                                            h3: ({ children }: any) => (
                                                <h3 className="text-lg font-bold mt-4 mb-2 text-gray-900">{children}</h3>
                                            ),
                                            // 自定义段落样式
                                            p: ({ children }: any) => (
                                                <p className="mb-4 text-gray-700 leading-relaxed">{children}</p>
                                            ),
                                            // 自定义列表样式
                                            ul: ({ children }: any) => (
                                                <ul className="list-disc list-inside mb-4 space-y-1 text-gray-700">{children}</ul>
                                            ),
                                            ol: ({ children }: any) => (
                                                <ol className="list-decimal list-inside mb-4 space-y-1 text-gray-700">{children}</ol>
                                            ),
                                            // 自定义链接样式（支持HTML中的a标签）
                                            a: ({ href, children, node, ...props }: any) => {
                                                // 如果是HTML中的a标签，保留原有属性
                                                if (node?.properties) {
                                                    return (
                                                        <a 
                                                            href={href || node.properties.href} 
                                                            target={node.properties.target || "_blank"}
                                                            rel={node.properties.rel || "noopener noreferrer"}
                                                            style={node.properties.style}
                                                            className={node.properties.className || "text-blue-600 hover:underline inline-flex items-center"}
                                                            {...props}
                                                        >
                                                            {children}
                                                        </a>
                                                    )
                                                }
                                                // 普通Markdown链接
                                                return (
                                                    <a href={href} className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer" {...props}>
                                                        {children}
                                                    </a>
                                                )
                                            },
                                            // 自定义图片样式（支持HTML中的img标签）
                                            img: ({ src, alt, node, ...props }: any) => {
                                                // 如果是HTML中的img标签，保留原有属性
                                                if (node?.properties) {
                                                    return (
                                                        <img 
                                                            src={src || node.properties.src}
                                                            alt={alt || node.properties.alt}
                                                            style={node.properties.style}
                                                            className={node.properties.className || "inline-block"}
                                                            {...props}
                                                        />
                                                    )
                                                }
                                                // 普通Markdown图片
                                                return (
                                                    <img src={src} alt={alt} className="max-w-full h-auto rounded" {...props} />
                                                )
                                            },
                                            // 自定义引用样式
                                            blockquote: ({ children }: any) => (
                                                <blockquote className="border-l-4 border-gray-300 pl-4 italic text-gray-600 my-4">
                                                    {children}
                                                </blockquote>
                                            ),
                                        }}
                                    >
                                        {readmeContent}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                                <p>未找到 README.md 文件</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === "files" && (
                    <div className="space-y-4">
                        <div className="border rounded-lg bg-white overflow-hidden">
                            {fileList.length > 0 ? (
                                <div className="divide-y">
                                    {fileList.map((file, index) => (
                                        <div
                                            key={file.fileKey || index}
                                            className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                {getFileIcon(file.fileName)}
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-sm font-medium text-gray-900 truncate">
                                                        {file.fileName}
                                                    </div>
                                                    <div className="text-xs text-gray-500 mt-1">
                                                        {formatFileSize(file.fileSize)}
                                                    </div>
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleOpenDetail(file)}
                                                className="ml-4"
                                            >
                                                <Info className="h-4 w-4 mr-1" />
                                                详情
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-gray-500">
                                    <File className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                                    <p>暂无文件</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* 文件详情对话框 */}
            <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{selectedFile?.fileName || "文件预览"}</DialogTitle>
                        <DialogDescription>
                            {selectedFile && formatFileSize(selectedFile.fileSize)}
                        </DialogDescription>
                    </DialogHeader>
                    
                    {selectedFile && (
                        <div className="space-y-4">
                            {/* 文件预览 */}
                            {canPreview(selectedFile.fileSize) ? (
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-500">文件预览</label>
                                    <div className="border rounded-lg p-4 bg-gray-50">
                                        {isImageFile(selectedFile.fileName) ? (
                                            // 图片文件直接显示，不需要加载内容
                                            <div className="max-h-96 overflow-auto flex justify-center">
                                                <img 
                                                    src={selectedFile.fileUrl} 
                                                    alt={selectedFile.fileName}
                                                    className="max-w-full h-auto rounded"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none'
                                                        const errorDiv = e.currentTarget.nextElementSibling as HTMLElement
                                                        if (errorDiv) errorDiv.style.display = 'block'
                                                    }}
                                                    crossOrigin="anonymous"
                                                />
                                                <div style={{ display: 'none' }} className="text-sm text-gray-500 py-4">
                                                    无法显示图片
                                                </div>
                                            </div>
                                        ) : (
                                            // 文本文件或其他可预览文件需要加载内容
                                            <div className="max-h-96 overflow-auto">
                                                {isLoadingContent ? (
                                                    <div className="flex items-center justify-center py-8">
                                                        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                                                        <span className="ml-2 text-sm text-gray-500">加载中...</span>
                                                    </div>
                                                ) : contentError ? (
                                                    <div className="text-sm text-red-500 py-4">
                                                        无法加载文件内容: {contentError}
                                                    </div>
                                                ) : fileContent !== null ? (
                                                    <pre className="text-xs font-mono whitespace-pre-wrap wrap-break-word bg-white p-4 rounded border">
                                                        {fileContent}
                                                    </pre>
                                                ) : isTextFile(selectedFile.fileName) ? (
                                                    <div className="text-sm text-gray-500 py-4">
                                                        正在加载文件内容...
                                                    </div>
                                                ) : (
                                                    <div className="text-sm text-gray-500 py-4">
                                                        此文件类型不支持预览
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-500">文件预览</label>
                                    <div className="border rounded-lg p-4 bg-gray-50">
                                        <p className="text-sm text-gray-500">
                                            文件大小超过5MB，不支持在线预览
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* 提交记录对话框 */}
            <Dialog open={isCommitsDialogOpen} onOpenChange={setIsCommitsDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>提交记录</DialogTitle>
                        <DialogDescription>
                            {model?.giteaRepo?.repo} - {selectedBranch} 分支
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4">
                        {isLoadingCommits ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                                <span className="ml-2 text-sm text-gray-500">加载中...</span>
                            </div>
                        ) : commits.length > 0 ? (
                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">提交信息</th>
                                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">提交ID</th>
                                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">作者</th>
                                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">时间</th>
                                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">详情</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {commits.map((commit) => (
                                            <tr key={commit.id} className="hover:bg-gray-50">
                                                <td className="px-4 py-3 text-sm text-gray-900">
                                                    <div className="max-w-md truncate" title={commit.message}>
                                                        {truncateCommitMessage(commit.message)}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600 font-mono">
                                                    {commit.id.substring(0, 8)}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">
                                                    {commit.author.name || commit.author.username}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">
                                                    {formatCommitTime(commit.timestamp)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <button
                                                        onClick={() => {
                                                            if (model?.giteaRepo) {
                                                                window.open(
                                                                    `${model.giteaRepo.htmlUrl}/commit/${commit.id}`,
                                                                    "_blank"
                                                                )
                                                            }
                                                        }}
                                                        className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
                                                    >
                                                        详情
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                <GitCommit className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                                <p>暂无提交记录</p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}