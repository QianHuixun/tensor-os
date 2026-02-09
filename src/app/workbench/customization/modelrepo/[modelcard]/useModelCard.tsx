"use client"

import { useCallback, useEffect, useState } from "react"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { FileItem, FileNode, Model } from "@/src/lib/types"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"
import { isImageFile, isTextFile } from "@/src/app/workbench/customization/modelrepo/[modelcard]/utils"

import type { UnknownRecord } from "@/src/lib/types/api"

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null

const pickString = (...values: unknown[]) => values.find((value) => typeof value === "string") as string | undefined

export function useModelCard(modelId: string) {
  const [activeTab, setActiveTab] = useState<"introduction" | "files">("introduction")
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

  const [branches, setBranches] = useState<Array<{ name: string }>>([])
  const [selectedBranch, setSelectedBranch] = useState<string>("main")
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false)
  const [commitCount, setCommitCount] = useState<number>(0)
  const [isLoadingCommits, setIsLoadingCommits] = useState(false)
  const [commits, setCommits] = useState<
    Array<{
      id: string
      message: string
      author: { name: string; username: string; date: string }
      timestamp: string
    }>
  >([])
  const [isCommitsDialogOpen, setIsCommitsDialogOpen] = useState(false)

  const buildFileTree = useCallback((modelData: Model) => {
    const tree: FileNode[] = []

    if (modelData.uploadMode === "folder" && modelData.files && modelData.files.length > 0) {
      const pathMap = new Map<string, FileNode>()

      modelData.files.forEach((file) => {
        const pathParts = file.filePath.split("/")
        let currentPath = ""

        pathParts.forEach((part, index) => {
          const isFile = index === pathParts.length - 1
          currentPath = currentPath ? `${currentPath}/${part}` : part

          if (!pathMap.has(currentPath)) {
            const parentPath = currentPath.substring(0, currentPath.lastIndexOf("/"))
            const parentNode = parentPath ? pathMap.get(parentPath) : null
            const targetLevel = parentNode ? parentNode.children! : tree

            const node: FileNode = {
              name: part,
              path: currentPath,
              type: isFile ? "file" : "folder",
              size: isFile ? file.fileSize : undefined,
              children: isFile ? undefined : [],
            }

            targetLevel.push(node)
            pathMap.set(currentPath, node)
          }
        })
      })
    } else if (modelData.fileKey) {
      const paths = modelData.fileKey.split("/")
      let currentLevel = tree

      paths.forEach((segment, index) => {
        const isFile = index === paths.length - 1
        const path = paths.slice(0, index + 1).join("/")

        let node = currentLevel.find((n) => n.name === segment && n.path === path)

        if (!node) {
          node = {
            name: segment,
            path: path,
            type: isFile ? "file" : "folder",
            size: isFile ? modelData.fileSize : undefined,
            children: isFile ? undefined : [],
          }
          currentLevel.push(node)
        }

        if (node.children) {
          currentLevel = node.children
        }
      })
    } else if (modelData.fileName) {
      tree.push({
        name: modelData.fileName,
        path: modelData.fileName,
        type: "file",
        size: modelData.fileSize,
      })
    }

    setFileTree(tree)
    const allFolders = new Set<string>()
    const collectFolders = (nodes: FileNode[]) => {
      nodes.forEach((node) => {
        if (node.type === "folder" && node.children) {
          allFolders.add(node.path)
          collectFolders(node.children)
        }
      })
    }
    collectFolders(tree)
    setExpandedFolders(allFolders)
  }, [])

  const getFileList = useCallback((modelData: Model): FileItem[] => {
    const files: FileItem[] = []

    if (modelData.uploadMode === "folder" && modelData.files) {
      files.push(...modelData.files)
    } else if (modelData.fileUrl && modelData.fileKey) {
      files.push({
        fileName: modelData.fileName,
        filePath: modelData.fileName,
        fileSize: modelData.fileSize,
        fileUrl: modelData.fileUrl,
        fileKey: modelData.fileKey,
      })
    }

    return files
  }, [])

  const loadReadmeContent = useCallback(async (fileKey: string, modelData: Model) => {
    setIsLoadingReadme(true)
    try {
      if (modelData.uploadType === "link" && modelData.giteaRepo) {
        const { giteaService } = await import("@/src/services/gitea")
        try {
          const content = await giteaService.getFileContent(
            modelData.giteaRepo.owner,
            modelData.giteaRepo.repo,
            "README.md"
          )
          setReadmeContent(content)
        } catch (error) {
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
  }, [])

  const loadFilesFromGitea = useCallback(
    async (owner: string, repo: string, branch?: string) => {
      try {
        const branchToUse = branch || selectedBranch
        const { giteaService } = await import("@/src/services/gitea")
        const files = await giteaService.getRepositoryFiles(owner, repo, branchToUse)
        setFileList(files)

        const tree: FileNode[] = []
        const pathMap = new Map<string, FileNode>()

        files.forEach((file) => {
          const pathParts = file.filePath.split("/")
          let currentPath = ""

          pathParts.forEach((part, index) => {
            const isFile = index === pathParts.length - 1
            currentPath = currentPath ? `${currentPath}/${part}` : part

            if (!pathMap.has(currentPath)) {
              const parentPath = currentPath.substring(0, currentPath.lastIndexOf("/"))
              const parentNode = parentPath ? pathMap.get(parentPath) : null
              const targetLevel = parentNode ? parentNode.children! : tree

              const node: FileNode = {
                name: part,
                path: currentPath,
                type: isFile ? "file" : "folder",
                size: isFile ? file.fileSize : undefined,
                children: isFile ? undefined : [],
              }

              targetLevel.push(node)
              pathMap.set(currentPath, node)
            }
          })
        })

        setFileTree(tree)

        const allFolders = new Set<string>()
        const collectFolders = (nodes: FileNode[]) => {
          nodes.forEach((node) => {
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
    },
    [selectedBranch]
  )

  useEffect(() => {
    const loadModelData = async () => {
      const storedModels = localStorage.getItem("modelRepo")
      if (storedModels) {
        try {
          const models: Model[] = JSON.parse(storedModels)
          const foundModel = models.find((m) => m.id === modelId)
          if (foundModel) {
            setModel(foundModel)

            if (foundModel.uploadType === "link" && foundModel.giteaRepo) {
              const { giteaService } = await import("@/src/services/gitea")
              try {
                const branchList = await giteaService.getBranches(
                  foundModel.giteaRepo.owner,
                  foundModel.giteaRepo.repo
                )
                setBranches(branchList.map((b) => ({ name: b.name })))

                const defaultBranch =
                  branchList.find((b) => b.name === "main")?.name || branchList[0]?.name || "main"
                setSelectedBranch(defaultBranch)

                const count = await giteaService.getCommitCount(
                  foundModel.giteaRepo.owner,
                  foundModel.giteaRepo.repo,
                  defaultBranch
                )
                setCommitCount(count)

                await loadFilesFromGitea(foundModel.giteaRepo.owner, foundModel.giteaRepo.repo, defaultBranch)
              } catch (error) {
                console.error("加载分支列表失败:", error)
                const fallbackBranch = "main"
                setSelectedBranch(fallbackBranch)
                await loadFilesFromGitea(foundModel.giteaRepo.owner, foundModel.giteaRepo.repo, fallbackBranch)
              }

              try {
                const { giteaService } = await import("@/src/services/gitea")
                const content = await giteaService.getFileContent(
                  foundModel.giteaRepo.owner,
                  foundModel.giteaRepo.repo,
                  "README.md"
                )
                setReadmeContent(content)
              } catch {
                try {
                  const { giteaService } = await import("@/src/services/gitea")
                  const content = await giteaService.getFileContent(
                    foundModel.giteaRepo.owner,
                    foundModel.giteaRepo.repo,
                    "README"
                  )
                  setReadmeContent(content)
                } catch {
                  // README not found
                }
              }
            } else {
              buildFileTree(foundModel)
              const files = getFileList(foundModel)
              setFileList(files)

              const readmeFile = files.find((file) => {
                const fileName = file.fileName.toLowerCase()
                return (
                  fileName === "readme.md" ||
                  fileName.endsWith("/readme.md") ||
                  fileName === "readme" ||
                  fileName.endsWith("/readme")
                )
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
  }, [buildFileTree, getFileList, loadFilesFromGitea, loadReadmeContent, modelId])

  const toggleFolder = useCallback((path: string) => {
    setExpandedFolders((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(path)) {
        newSet.delete(path)
      } else {
        newSet.add(path)
      }
      return newSet
    })
  }, [])

  const loadFileContent = useCallback(
    async (fileKey: string) => {
      setIsLoadingContent(true)
      setContentError(null)

      try {
        if (model && model.uploadType === "link" && model.giteaRepo) {
          const { giteaService } = await import("@/src/services/gitea")
          const content = await giteaService.getFileContent(
            model.giteaRepo.owner,
            model.giteaRepo.repo,
            fileKey
          )
          setFileContent(content)
        } else {
          const storageConfig = getStorageConfig()
          const s3Provider = new S3Provider(storageConfig)
          const content = await s3Provider.getFileContentByKey(fileKey)
          setFileContent(content)
        }
      } catch (error) {
        console.error("Failed to load file content:", error)
        const errorMessage = error instanceof Error ? error.message : "加载文件内容失败"
        setContentError(errorMessage)
        if (errorMessage.includes("403") || errorMessage.includes("Forbidden")) {
          setContentError("无法读取文件：权限不足，请检查文件访问权限")
        } else if (errorMessage.includes("CORS") || errorMessage.includes("Failed to fetch")) {
          setContentError("无法读取文件：可能是跨域问题或文件不可访问")
        } else if (errorMessage.includes("目录")) {
          setContentError("无法读取文件：选择的路径是一个目录，不是文件")
        }
      } finally {
        setIsLoadingContent(false)
      }
    },
    [model]
  )

  const handleOpenDetail = useCallback(
    (file: FileItem) => {
      setSelectedFile(file)
      setIsDetailDialogOpen(true)
      setFileContent(null)
      setContentError(null)

      const maxPreviewSize = 5 * 1024 * 1024
      if (file.fileSize < maxPreviewSize && !isImageFile(file.fileName)) {
        if (isTextFile(file.fileName)) {
          loadFileContent(file.fileKey)
        }
      }
    },
    [loadFileContent]
  )

  const loadCommits = useCallback(async () => {
    if (!model || !model.giteaRepo) return

    setIsLoadingCommits(true)
    try {
      const { giteaService } = await import("@/src/services/gitea")

      const commitList = await giteaService.getCommitHistory(
        model.giteaRepo.owner,
        model.giteaRepo.repo,
        selectedBranch,
        1,
        100
      )

      if (!Array.isArray(commitList)) {
        setCommits([])
        return
      }

      const formattedCommits = commitList.map((commit) => {
        const commitRecord = isRecord(commit) ? commit : {}
        const commitInfo = isRecord(commitRecord.commit) ? commitRecord.commit : {}
        const authorRecord = isRecord(commitRecord.author)
          ? commitRecord.author
          : isRecord(commitRecord.committer)
          ? commitRecord.committer
          : {}
        const commitAuthor = isRecord(commitInfo.author) ? commitInfo.author : {}
        const id = pickString(commitRecord.id, commitRecord.sha) || ""
        const message = pickString(commitRecord.message, commitInfo.message) || ""
        const authorName = pickString(authorRecord.name, commitAuthor.name) || "未知"
        const authorUsername =
          pickString(authorRecord.username, commitAuthor.username, authorRecord.login) || "未知"
        const authorDate = pickString(authorRecord.date, commitAuthor.date, commitRecord.timestamp) || ""
        const timestamp = pickString(commitRecord.timestamp, commitAuthor.date) || new Date().toISOString()
        return {
          id,
          message,
          author: {
            name: authorName,
            username: authorUsername,
            date: authorDate,
          },
          timestamp,
        }
      })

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
  }, [model, selectedBranch])

  const handleBranchChange = useCallback(
    async (branch: string) => {
      setSelectedBranch(branch)
      setIsBranchDropdownOpen(false)

      if (model && model.giteaRepo) {
        await loadFilesFromGitea(model.giteaRepo.owner, model.giteaRepo.repo, branch)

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
    },
    [loadFilesFromGitea, model]
  )

  const handleOpenCommitsDialog = useCallback(async () => {
    setIsCommitsDialogOpen(true)
    if (commits.length === 0) {
      await loadCommits()
    }
  }, [commits.length, loadCommits])

  const renderFileNode = useCallback(
    (node: FileNode, level: number = 0) => {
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
                  <span className="text-gray-500">{isExpanded ? "v" : ">"}</span>
                ) : (
                  <div className="w-4 h-4" />
                )}
                <span className="text-sm">{node.name}</span>
              </>
            ) : (
              <>
                <div className="w-4 h-4" />
                <span className="text-sm text-gray-700">{node.name}</span>
                {node.size !== undefined && (
                  <span className="text-xs text-gray-500 ml-auto">{formatFileSize(node.size)}</span>
                )}
              </>
            )}
          </div>
          {node.type === "folder" && hasChildren && isExpanded && (
            <div>{node.children!.map((child) => renderFileNode(child, level + 1))}</div>
          )}
        </div>
      )
    },
    [expandedFolders, toggleFolder]
  )

  return {
    activeTab,
    setActiveTab,
    model,
    fileTree,
    renderFileNode,
    fileList,
    selectedFile,
    setSelectedFile,
    isDetailDialogOpen,
    setIsDetailDialogOpen,
    fileContent,
    isLoadingContent,
    contentError,
    readmeContent,
    isLoadingReadme,
    branches,
    selectedBranch,
    isBranchDropdownOpen,
    setIsBranchDropdownOpen,
    commitCount,
    isLoadingCommits,
    commits,
    isCommitsDialogOpen,
    setIsCommitsDialogOpen,
    handleOpenDetail,
    handleBranchChange,
    handleOpenCommitsDialog,
  }
}
