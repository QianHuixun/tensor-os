import { create } from "zustand"
import type { ModelCardStore } from "@/src/lib/types/stores"
import type { FileItem, FileNode, Model } from "@/src/lib/types"
import type { UnknownRecord } from "@/src/lib/types/api"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { useModelStore } from "@/src/lib/stores/model/model.store"
import { isImageFile, isTextFile } from "@/src/app/workbench/customization/modelrepo/[modelcard]/utils"

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null

const pickString = (...values: unknown[]) =>
  values.find((value) => typeof value === "string") as string | undefined

const initialState = {
  activeTab: "introduction" as const,
  model: null as Model | null,
  fileTree: [] as FileNode[],
  expandedFolders: new Set<string>(),
  fileList: [] as FileItem[],
  selectedFile: null as FileItem | null,
  isDetailDialogOpen: false,
  fileContent: null as string | null,
  isLoadingContent: false,
  contentError: null as string | null,
  readmeContent: null as string | null,
  isLoadingReadme: false,
  branches: [] as Array<{ name: string }>,
  selectedBranch: "main",
  isBranchDropdownOpen: false,
  commitCount: 0,
  isLoadingCommits: false,
  commits: [] as ModelCardStore["commits"],
  isCommitsDialogOpen: false,
}

export const useModelCardStore = create<ModelCardStore>((set, get) => ({
  ...initialState,

  // Simple setters
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedFile: (file) => set({ selectedFile: file }),
  setIsDetailDialogOpen: (open) => set({ isDetailDialogOpen: open }),
  setIsBranchDropdownOpen: (open) => set({ isBranchDropdownOpen: open }),
  setIsCommitsDialogOpen: (open) => set({ isCommitsDialogOpen: open }),

  // Actions
  buildFileTree: (modelData) => {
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
    set({ fileTree: tree, expandedFolders: allFolders })
  },

  getFileList: (modelData) => {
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
  },

  loadReadmeContent: async (fileKey, modelData) => {
    set({ isLoadingReadme: true })
    try {
      if (modelData.uploadType === "link" && modelData.giteaRepo) {
        const { giteaService } = await import("@/src/services/gitea")
        try {
          const content = await giteaService.getFileContent(
            modelData.giteaRepo.owner,
            modelData.giteaRepo.repo,
            "README.md"
          )
          set({ readmeContent: content })
        } catch (error) {
          try {
            const content = await giteaService.getFileContent(
              modelData.giteaRepo.owner,
              modelData.giteaRepo.repo,
              "README"
            )
            set({ readmeContent: content })
          } catch {
            console.error("Failed to load README from Gitea:", error)
            set({ readmeContent: null })
          }
        }
      } else {
        const storageConfig = getStorageConfig()
        const s3Provider = new S3Provider(storageConfig)
        const content = await s3Provider.getFileContentByKey(fileKey)
        set({ readmeContent: content })
      }
    } catch (error) {
      console.error("Failed to load README content:", error)
      set({ readmeContent: null })
    } finally {
      set({ isLoadingReadme: false })
    }
  },

  loadFilesFromGitea: async (owner, repo, branch?) => {
    try {
      const branchToUse = branch || get().selectedBranch
      const { giteaService } = await import("@/src/services/gitea")
      const files = await giteaService.getRepositoryFiles(owner, repo, branchToUse)
      set({ fileList: files })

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
      set({ fileTree: tree, expandedFolders: allFolders })
    } catch (error) {
      console.error("Failed to load files from Gitea:", error)
      set({ fileList: [], fileTree: [] })
    }
  },

  loadModelData: async (modelId) => {
    try {
      const { fetchModels, getModelById } = useModelStore.getState()
      await fetchModels()
      const foundModel = getModelById(modelId)
      if (foundModel) {
        set({ model: foundModel })

        if (foundModel.uploadType === "link" && foundModel.giteaRepo) {
          const { giteaService } = await import("@/src/services/gitea")
          try {
            const branchList = await giteaService.getBranches(
              foundModel.giteaRepo.owner,
              foundModel.giteaRepo.repo
            )
            set({ branches: branchList.map((b) => ({ name: b.name })) })

            const defaultBranch =
              branchList.find((b) => b.name === "main")?.name || branchList[0]?.name || "main"
            set({ selectedBranch: defaultBranch })

            const count = await giteaService.getCommitCount(
              foundModel.giteaRepo.owner,
              foundModel.giteaRepo.repo,
              defaultBranch
            )
            set({ commitCount: count })

            await get().loadFilesFromGitea(foundModel.giteaRepo.owner, foundModel.giteaRepo.repo, defaultBranch)
          } catch (error) {
            console.error("加载分支列表失败:", error)
            const fallbackBranch = "main"
            set({ selectedBranch: fallbackBranch })
            await get().loadFilesFromGitea(foundModel.giteaRepo.owner, foundModel.giteaRepo.repo, fallbackBranch)
          }

          try {
            const { giteaService } = await import("@/src/services/gitea")
            const content = await giteaService.getFileContent(
              foundModel.giteaRepo.owner,
              foundModel.giteaRepo.repo,
              "README.md"
            )
            set({ readmeContent: content })
          } catch {
            try {
              const { giteaService } = await import("@/src/services/gitea")
              const content = await giteaService.getFileContent(
                foundModel.giteaRepo.owner,
                foundModel.giteaRepo.repo,
                "README"
              )
              set({ readmeContent: content })
            } catch {
              // README not found
            }
          }
        } else {
          get().buildFileTree(foundModel)
          const files = get().getFileList(foundModel)
          set({ fileList: files })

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
            get().loadReadmeContent(readmeFile.fileKey, foundModel)
          }
        }
      }
    } catch (error) {
      console.error("Failed to load models:", error)
    }
  },

  toggleFolder: (path) => {
    set((state) => {
      const newSet = new Set(state.expandedFolders)
      if (newSet.has(path)) {
        newSet.delete(path)
      } else {
        newSet.add(path)
      }
      return { expandedFolders: newSet }
    })
  },

  loadFileContent: async (fileKey) => {
    set({ isLoadingContent: true, contentError: null })

    try {
      const { model } = get()
      if (model && model.uploadType === "link" && model.giteaRepo) {
        const { giteaService } = await import("@/src/services/gitea")
        const content = await giteaService.getFileContent(
          model.giteaRepo.owner,
          model.giteaRepo.repo,
          fileKey
        )
        set({ fileContent: content })
      } else {
        const storageConfig = getStorageConfig()
        const s3Provider = new S3Provider(storageConfig)
        const content = await s3Provider.getFileContentByKey(fileKey)
        set({ fileContent: content })
      }
    } catch (error) {
      console.error("Failed to load file content:", error)
      const errorMessage = error instanceof Error ? error.message : "加载文件内容失败"
      let finalError = errorMessage
      if (errorMessage.includes("403") || errorMessage.includes("Forbidden")) {
        finalError = "无法读取文件：权限不足，请检查文件访问权限"
      } else if (errorMessage.includes("CORS") || errorMessage.includes("Failed to fetch")) {
        finalError = "无法读取文件：可能是跨域问题或文件不可访问"
      } else if (errorMessage.includes("目录")) {
        finalError = "无法读取文件：选择的路径是一个目录，不是文件"
      }
      set({ contentError: finalError })
    } finally {
      set({ isLoadingContent: false })
    }
  },

  handleOpenDetail: (file) => {
    set({
      selectedFile: file,
      isDetailDialogOpen: true,
      fileContent: null,
      contentError: null,
    })

    const maxPreviewSize = 5 * 1024 * 1024
    if (file.fileSize < maxPreviewSize && !isImageFile(file.fileName)) {
      if (isTextFile(file.fileName)) {
        get().loadFileContent(file.fileKey)
      }
    }
  },

  loadCommits: async () => {
    const { model, selectedBranch } = get()
    if (!model || !model.giteaRepo) return

    set({ isLoadingCommits: true })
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
        set({ commits: [] })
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

      set({ commits: formattedCommits })
    } catch (error) {
      console.error("加载提交记录失败:", error)
      if (error instanceof Error) {
        console.error("错误详情:", error.message)
        console.error("错误堆栈:", error.stack)
      }
      set({ commits: [] })
    } finally {
      set({ isLoadingCommits: false })
    }
  },

  handleBranchChange: async (branch) => {
    set({ selectedBranch: branch, isBranchDropdownOpen: false })

    const { model } = get()
    if (model && model.giteaRepo) {
      await get().loadFilesFromGitea(model.giteaRepo.owner, model.giteaRepo.repo, branch)

      try {
        const { giteaService } = await import("@/src/services/gitea")
        const content = await giteaService.getFileContent(
          model.giteaRepo.owner,
          model.giteaRepo.repo,
          "README.md",
          branch
        )
        set({ readmeContent: content })
      } catch {
        try {
          const { giteaService } = await import("@/src/services/gitea")
          const content = await giteaService.getFileContent(
            model.giteaRepo.owner,
            model.giteaRepo.repo,
            "README",
            branch
          )
          set({ readmeContent: content })
        } catch {
          set({ readmeContent: null })
        }
      }

      try {
        const { giteaService } = await import("@/src/services/gitea")
        const count = await giteaService.getCommitCount(
          model.giteaRepo.owner,
          model.giteaRepo.repo,
          branch
        )
        set({ commitCount: count })
      } catch (error) {
        console.error("获取提交总数失败:", error)
      }
    }
  },

  handleOpenCommitsDialog: async () => {
    set({ isCommitsDialogOpen: true })
    if (get().commits.length === 0) {
      await get().loadCommits()
    }
  },

  reset: () => set({ ...initialState, expandedFolders: new Set<string>() }),
}))
