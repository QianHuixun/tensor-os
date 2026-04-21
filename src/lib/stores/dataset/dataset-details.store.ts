import { create } from "zustand"
import type { DatasetDetailsStore } from "@/src/lib/types/stores"
import type { Dataset, DatasetVersion, FileItem } from "@/src/lib/types"
import { getDatasetVersions, replaceDatasets, replaceDatasetVersions } from "@/src/services/metadata"
import { useDatasetStore } from "@/src/lib/stores/dataset/dataset.store"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"

const initialState = {
  dataset: null as Dataset | null,
  versions: [] as DatasetVersion[],
  selectedVersion: null as DatasetVersion | null,
  activeTab: "preview" as const,
  selectedFile: null as FileItem | null,
  fileContent: "",
  isLoadingContent: false,
  contentError: "",
  deleteDialogOpen: false,
  versionToDelete: null as DatasetVersion | null,
  isDeleting: false,
}

export const useDatasetDetailsStore = create<DatasetDetailsStore>((set, get) => ({
  ...initialState,

  // Simple setters
  setSelectedVersion: (version) => set({ selectedVersion: version }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedFile: (file) => set({ selectedFile: file }),
  setFileContent: (content) => set({ fileContent: content }),
  setDeleteDialogOpen: (open) => set({ deleteDialogOpen: open }),

  // Actions
  loadFilesFromGitea: async (owner, repo, commitHash?, branch?) => {
    try {
      const { giteaService } = await import("@/src/services/gitea")

      if (commitHash) {
        console.log(`使用 commit hash 加载文件快照: ${commitHash}`)
        const files = await giteaService.getRepositoryFiles(owner, repo, commitHash)
        console.log(`从 Gitea 加载文件列表成功: ${files.length} 个文件 (commit: ${commitHash.substring(0, 7)})`)
        return files
      }

      let branchToUse = branch
      if (!branchToUse) {
        try {
          const branches = await giteaService.getBranches(owner, repo)
          branchToUse =
            branches.find((b) => b.name === "main")?.name ||
            branches.find((b) => b.name === "master")?.name ||
            branches[0]?.name ||
            "main"
          console.log("自动检测到的默认分支:", branchToUse)
        } catch (error) {
          console.warn("获取分支列表失败，尝试使用默认分支:", error)
          branchToUse = "main"
        }
      }

      const files = await giteaService.getRepositoryFiles(owner, repo, branchToUse)
      console.log(`从 Gitea 加载文件列表成功: ${files.length} 个文件 (分支: ${branchToUse})`)
      return files
    } catch (error) {
      console.error("从 Gitea 加载文件列表失败:", error)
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
  },

  loadDatasetAndVersions: async (datasetId) => {
    if (!datasetId) {
      return { notFound: true }
    }

    let foundDataset: Dataset | null = null

    try {
      const { fetchDatasets } = useDatasetStore.getState()
      await fetchDatasets()
      const datasets = useDatasetStore.getState().datasets
      foundDataset = datasets.find((d) => d.id === datasetId) || null
      if (foundDataset) {
        set({ dataset: foundDataset })
      } else {
        alert("未找到数据集")
        return { notFound: true }
      }
    } catch (error) {
      console.error("Failed to load datasets metadata:", error)
      return { notFound: true }
    }

    if (!foundDataset) return { notFound: true }

    try {
      const allVersions = await getDatasetVersions()
      const datasetVersions = allVersions.filter((v) => {
        if (v.datasetId) {
          return v.datasetId === datasetId
        }
        if (v.uploadType === "local" && v.files && v.files.length > 0) {
          const firstFileKey = v.files[0].fileKey
          if (firstFileKey && firstFileKey.startsWith(`datasets/${foundDataset.name}/`)) {
            return true
          }
        }
        return false
      })

      if (datasetVersions.length > 0) {
        for (const version of datasetVersions) {
          if (version.uploadType === "link" && version.giteaRepo) {
            try {
              const files = await get().loadFilesFromGitea(
                version.giteaRepo.owner,
                version.giteaRepo.repo,
                version.commitHash
              )
              version.files = files
            } catch (error) {
              console.error(`加载版本 ${version.version} 的文件列表失败:`, error)
            }
          }
        }

        datasetVersions.sort((a, b) => {
          const aNum = parseInt(a.version.replace("V", "")) || 0
          const bNum = parseInt(b.version.replace("V", "")) || 0
          return bNum - aNum
        })

        const hasV1InVersions = datasetVersions.some((v) => v.version === "V1")
        if (!hasV1InVersions) {
          if (foundDataset.uploadType === "link" && foundDataset.giteaRepo) {
            try {
              const v1VersionInStorage = datasetVersions.find((v) => v.version === "V1")
              const commitHash = v1VersionInStorage?.commitHash

              const files = await get().loadFilesFromGitea(
                foundDataset.giteaRepo.owner,
                foundDataset.giteaRepo.repo,
                commitHash
              )
              const v1Version: DatasetVersion = {
                datasetId: foundDataset.id,
                version: "V1",
                description: "",
                files: files,
                uploadType: "link",
                commitHash: commitHash,
                createTime: foundDataset.createTime,
                updateTime: foundDataset.updateTime,
                giteaRepo: foundDataset.giteaRepo,
              }
              datasetVersions.push(v1Version)
            } catch (error) {
              console.error("从 Gitea 加载 V1 版本文件失败:", error)
            }
          } else if (foundDataset.files && foundDataset.files.length > 0) {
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

          if (datasetVersions.length > 0) {
            datasetVersions.sort((a, b) => {
              const aNum = parseInt(a.version.replace("V", "")) || 0
              const bNum = parseInt(b.version.replace("V", "")) || 0
              return bNum - aNum
            })
          }
        }

        set({ versions: datasetVersions })

        if (datasetVersions.length > 0) {
          set({ selectedVersion: datasetVersions[0] })
        }
      } else if (foundDataset.uploadType === "link" && foundDataset.giteaRepo) {
        try {
          const v1Version = allVersions.find(
            (v) => v.datasetId === foundDataset.id && v.version === (foundDataset.latestVersion || "V1")
          )
          const commitHash = v1Version?.commitHash

          const files = await get().loadFilesFromGitea(
            foundDataset.giteaRepo.owner,
            foundDataset.giteaRepo.repo,
            commitHash
          )
          const fallbackVersion: DatasetVersion = {
            datasetId: foundDataset.id,
            version: foundDataset.latestVersion || "V1",
            description: "",
            files: files,
            uploadType: "link",
            commitHash: commitHash,
            createTime: foundDataset.createTime,
            updateTime: foundDataset.updateTime,
            giteaRepo: foundDataset.giteaRepo,
          }
          set({ versions: [fallbackVersion], selectedVersion: fallbackVersion })
        } catch (error) {
          console.error("从 Gitea 加载文件失败:", error)
        }
      } else if (foundDataset.files && foundDataset.files.length > 0) {
        const fallbackVersion: DatasetVersion = {
          datasetId: foundDataset.id,
          version: foundDataset.latestVersion || "V1",
          description: "",
          files: foundDataset.files,
          uploadType: foundDataset.uploadType || "local",
          createTime: foundDataset.createTime,
          updateTime: foundDataset.updateTime,
        }
        set({ versions: [fallbackVersion], selectedVersion: fallbackVersion })
      }
    } catch (error) {
      console.error("Failed to load dataset versions metadata:", error)
    }

    return { notFound: false }
  },

  loadFileContent: async (file) => {
    set({ isLoadingContent: true, contentError: "", fileContent: "" })

    const binaryExtensions = [
      ".parquet",
      ".pkl",
      ".bin",
      ".dat",
      ".zip",
      ".tar",
      ".gz",
      ".png",
      ".jpg",
      ".jpeg",
      ".gif",
      ".pdf",
    ]
    const isBinary = binaryExtensions.some((ext) => file.fileName.toLowerCase().endsWith(ext))

    if (isBinary) {
      set({
        contentError: `此文件类型 (${file.fileName.split(".").pop()?.toUpperCase()}) 为二进制格式，暂不支持预览`,
        isLoadingContent: false,
      })
      return
    }

    try {
      const { selectedVersion } = get()
      if (selectedVersion && selectedVersion.uploadType === "link" && selectedVersion.giteaRepo) {
        const { giteaService } = await import("@/src/services/gitea")

        const ref = selectedVersion.commitHash || "main"

        try {
          const content = await giteaService.getFileContent(
            selectedVersion.giteaRepo.owner,
            selectedVersion.giteaRepo.repo,
            file.fileKey,
            ref
          )
          set({ fileContent: content || "" })
        } catch (error) {
          if (selectedVersion.commitHash) {
            console.warn("使用 commit hash 获取文件失败，尝试使用分支:", error)
            try {
              const branches = await giteaService.getBranches(
                selectedVersion.giteaRepo.owner,
                selectedVersion.giteaRepo.repo
              )
              const branchToUse =
                branches.find((b) => b.name === "main")?.name ||
                branches.find((b) => b.name === "master")?.name ||
                branches[0]?.name ||
                "main"
              const content = await giteaService.getFileContent(
                selectedVersion.giteaRepo.owner,
                selectedVersion.giteaRepo.repo,
                file.fileKey,
                branchToUse
              )
              set({ fileContent: content || "" })
            } catch (fallbackError) {
              throw fallbackError
            }
          } else {
            throw error
          }
        }
      } else {
        const storageConfig = getStorageConfig()
        const s3Provider = new S3Provider(storageConfig)
        const content = await s3Provider.getFileContentByKey(file.fileKey)
        set({ fileContent: content || "" })
      }
    } catch (error) {
      console.error("加载文件内容失败:", error)
      const errorMessage = error instanceof Error ? error.message : "未知错误"
      let finalError = `加载文件失败: ${errorMessage}`
      if (errorMessage.includes("目录")) {
        finalError = "无法读取文件：选择的路径是一个目录，不是文件"
      }
      set({ contentError: finalError })
    } finally {
      set({ isLoadingContent: false })
    }
  },

  handleFileSelect: (file) => {
    set({ selectedFile: file })
    if (file.fileKey) {
      get().loadFileContent(file)
    }
  },

  handleDeleteVersionClick: (version) => {
    set({ versionToDelete: version, deleteDialogOpen: true })
  },

  handleDeleteVersion: async (datasetId, onAllDeleted) => {
    const { versionToDelete, versions, dataset, selectedVersion } = get()
    if (!versionToDelete) return
    if (typeof window === "undefined") return

    set({ isDeleting: true, deleteDialogOpen: false })

    try {
      const versionNum = parseInt(versionToDelete.version.replace("V", "")) || 0
      const versionsToDelete = versions.filter((v) => {
        const vNum = parseInt(v.version.replace("V", "")) || 0
        return vNum >= versionNum
      })

      const targetVersion = versions.find((v) => {
        const vNum = parseInt(v.version.replace("V", "")) || 0
        return vNum === versionNum - 1
      })

      if (versionToDelete.uploadType === "link" && versionToDelete.giteaRepo && dataset?.giteaRepo) {
        if (!targetVersion) {
          try {
            const { giteaService } = await import("@/src/services/gitea")
            await giteaService.deleteRepository(dataset.giteaRepo.owner, dataset.giteaRepo.repo)
            console.log("✓ Gitea 仓库删除成功:", `${dataset.giteaRepo.owner}/${dataset.giteaRepo.repo}`)
          } catch (giteaError) {
            console.error("删除 Gitea 仓库失败:", giteaError)
            if (giteaError instanceof Error) {
              console.error("错误详情:", giteaError.message)
            }
            alert(
              `警告：删除 Gitea 仓库失败，但版本信息已从列表中移除。\n错误: ${
                giteaError instanceof Error ? giteaError.message : "未知错误"
              }`
            )
          }
        } else if (targetVersion.commitHash) {
          try {
            console.log(
              `正在执行 git revert，回退到版本 ${targetVersion.version} (commit: ${targetVersion.commitHash.substring(0, 7)})`
            )

            const { apiClient } = await import("@/src/lib/request/api")
            await apiClient.post("/api/git/revert", {
              giteaRepoUrl: dataset.giteaRepo.cloneUrl,
              owner: dataset.giteaRepo.owner,
              repo: dataset.giteaRepo.repo,
              targetCommitHash: targetVersion.commitHash,
            })
          } catch (revertError) {
            console.error("Git revert 失败:", revertError)
            const errorMessage = revertError instanceof Error ? revertError.message : "未知错误"
            alert(`Git revert 失败: ${errorMessage}\n\n版本信息将从列表中移除，但 Gitea 仓库可能未回退。`)
          }
        } else {
          console.warn("目标版本缺少 commit hash，跳过 git revert")
        }
      }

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
          const storageConfig = getStorageConfig()
          const s3Provider = new S3Provider(storageConfig)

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
              `警告：成功删除 ${successCount}/${allFilesToDelete.length} 个文件，部分文件删除失败。\n\n失败的文件:\n${failedResults
                .map((r) => `- ${r.file} (${r.version})`)
                .join("\n")}\n\n请检查控制台日志获取详细信息。`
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

      try {
        const allVersions = await getDatasetVersions()
        const versionsToDeleteSet = new Set(versionsToDelete.map((v) => v.version))
        const remainingVersions = allVersions.filter((v) => {
          if (v.datasetId && v.version) {
            return !(v.datasetId === versionToDelete.datasetId && versionsToDeleteSet.has(v.version))
          }
          if (v.uploadType === "local" && v.files && v.files.length > 0 && dataset) {
            const firstFileKey = v.files[0].fileKey
            for (const ver of versionsToDelete) {
              if (firstFileKey && firstFileKey.startsWith(`datasets/${dataset.name}/${ver.version}/`)) {
                return false
              }
            }
          }
          return true
        })
        await replaceDatasetVersions(remainingVersions)
      } catch (error) {
        console.error("删除版本数据失败:", error)
      }

      const updatedVersions = versions.filter((v) => {
        const vNum = parseInt(v.version.replace("V", "")) || 0
        return vNum < versionNum
      })
      set({ versions: updatedVersions })

      if (dataset) {
        try {
          const datasets = useDatasetStore.getState().datasets
          const { updateDataset } = useDatasetStore.getState()

          if (updatedVersions.length === 0) {
            const remainingDatasets = datasets.filter((d) => d.id !== datasetId)
            await replaceDatasets(remainingDatasets)
            useDatasetStore.setState({ datasets: remainingDatasets })
            alert("该数据集的所有版本已删除，数据集已从列表中移除")
            onAllDeleted()
            return
          } else {
            const sortedVersions = [...updatedVersions].sort((a, b) => {
              const aNum = parseInt(a.version.replace("V", "")) || 0
              const bNum = parseInt(b.version.replace("V", "")) || 0
              return bNum - aNum
            })
            const latestVersion = sortedVersions[0]

            const latestDataVolume = latestVersion.files?.length || 0

            let latestUpdateTime: string
            if (latestVersion.updateTime) {
              if (latestVersion.updateTime.includes("T")) {
                latestUpdateTime = new Date(latestVersion.updateTime)
                  .toLocaleString("zh-CN", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })
                  .replace(/\//g, "-")
                  .replace(/,/g, "")
              } else {
                latestUpdateTime = latestVersion.updateTime
              }
            } else if (latestVersion.createTime) {
              if (latestVersion.createTime.includes("T")) {
                latestUpdateTime = new Date(latestVersion.createTime)
                  .toLocaleString("zh-CN", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })
                  .replace(/\//g, "-")
                  .replace(/,/g, "")
              } else {
                latestUpdateTime = latestVersion.createTime
              }
            } else {
              latestUpdateTime = new Date()
                .toLocaleString("zh-CN", {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })
                .replace(/\//g, "-")
                .replace(/,/g, "")
            }

            const shouldClearFiles =
              versionToDelete.version === "V1" &&
              dataset.files &&
              dataset.files.length > 0 &&
              versionToDelete.files?.some((vFile) => dataset.files?.some((dFile) => dFile.fileKey === vFile.fileKey))

            const updatedDatasets = datasets.map((d) => {
              if (d.id === datasetId) {
                return {
                  ...d,
                  latestVersion: latestVersion.version,
                  dataVolume: latestDataVolume,
                  updateTime: latestUpdateTime,
                  files: shouldClearFiles ? [] : d.files,
                }
              }
              return d
            })
            await replaceDatasets(updatedDatasets)
            updateDataset(datasetId, {
              latestVersion: latestVersion.version,
              dataVolume: latestDataVolume,
              updateTime: latestUpdateTime,
              files: shouldClearFiles ? [] : dataset.files,
            })

            set((state) => {
              if (state.dataset) {
                return {
                  dataset: {
                    ...state.dataset,
                    latestVersion: latestVersion.version,
                    dataVolume: latestDataVolume,
                    updateTime: latestUpdateTime,
                    files: shouldClearFiles ? [] : state.dataset.files,
                  },
                }
              }
              return {}
            })
          }
        } catch (error) {
          console.error("更新数据集失败:", error)
        }
      }

      if (selectedVersion?.version === versionToDelete.version) {
        if (updatedVersions.length > 0) {
          set({ selectedVersion: updatedVersions[0] })
        } else {
          set({ selectedVersion: null })
        }
        set({ selectedFile: null, fileContent: "" })
      }

    } catch (error) {
      console.error("删除版本失败:", error)
      if (error instanceof Error) {
        console.error("错误详情:", error.message, error.stack)
      }
      alert("删除版本失败，请重试")
      await get().loadDatasetAndVersions(datasetId)
    } finally {
      set({ isDeleting: false })
    }
  },

  reset: () => set({ ...initialState }),
}))
