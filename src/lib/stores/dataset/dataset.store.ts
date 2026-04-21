import { create } from "zustand"
import type { DatasetStore } from "@/src/lib/types/stores"
import { getDatasets, getDatasetVersions, replaceDatasets, replaceDatasetVersions } from "@/src/services/metadata"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import type { Dataset } from "@/src/lib/types"

async function deleteLocalUploadFiles(datasetToDelete: Dataset, datasetId: string) {
  const storageConfig = getStorageConfig()
  const s3Provider = new S3Provider(storageConfig)

  const allFilesToDelete: Array<{ fileName: string; fileKey: string }> = []

  if (datasetToDelete.files && datasetToDelete.files.length > 0) {
    datasetToDelete.files.forEach((file) => {
      if (file.fileKey) {
        allFilesToDelete.push({ fileName: file.fileName, fileKey: file.fileKey })
      }
    })
  }

  const versions = await getDatasetVersions()
  const datasetVersions = versions.filter((v) => {
    if (v.datasetId) return v.datasetId === datasetId
    if (v.uploadType === "local" && v.files && v.files.length > 0) {
      const firstFileKey = v.files[0].fileKey
      if (firstFileKey && firstFileKey.startsWith(`datasets/${datasetToDelete.name}/`)) return true
    }
    return false
  })

  datasetVersions.forEach((version) => {
    if (version.files && version.files.length > 0) {
      version.files.forEach((file) => {
        if (file.fileKey && !allFilesToDelete.some((f) => f.fileKey === file.fileKey)) {
          allFilesToDelete.push({ fileName: file.fileName, fileKey: file.fileKey })
        }
      })
    }
  })

  const remainingVersions = versions.filter((v) => {
    if (v.datasetId) return v.datasetId !== datasetId
    if (v.uploadType === "local" && v.files && v.files.length > 0) {
      const firstFileKey = v.files[0].fileKey
      if (firstFileKey && firstFileKey.startsWith(`datasets/${datasetToDelete.name}/`)) return false
    }
    return true
  })
  await replaceDatasetVersions(remainingVersions)

  if (allFilesToDelete.length > 0) {
    const results = await Promise.all(
      allFilesToDelete.map(async (file) => {
        try {
          await s3Provider.deleteFile(file.fileKey)
          console.log("S3 文件删除成功:", file.fileKey)
          return { success: true, file: file.fileName, key: file.fileKey }
        } catch (error) {
          console.error(`删除文件失败 ${file.fileKey}:`, error)
          return { success: false, file: file.fileName, key: file.fileKey, error: error instanceof Error ? error.message : String(error) }
        }
      })
    )

    const failedResults = results.filter((r) => !r.success)
    if (failedResults.length > 0) {
      const successCount = results.filter((r) => r.success).length
      alert(`警告：成功删除 ${successCount}/${allFilesToDelete.length} 个文件，部分文件删除失败。\n\n失败的文件:\n${failedResults.map((r) => `- ${r.file}`).join("\n")}`)
    }
  }
}

async function deleteLinkRepoAndVersions(datasetToDelete: Dataset, datasetId: string) {
  if (datasetToDelete.giteaRepo) {
    try {
      const { giteaService } = await import("@/src/services/gitea")
      await giteaService.deleteRepository(datasetToDelete.giteaRepo.owner, datasetToDelete.giteaRepo.repo)
    } catch (giteaError) {
      console.error("删除 Gitea 仓库失败:", giteaError)
      alert(`警告：删除 Gitea 仓库失败，但数据集信息已从列表中移除。\n错误: ${giteaError instanceof Error ? giteaError.message : "未知错误"}`)
    }
  }

  try {
    const versions = await getDatasetVersions()
    const remainingVersions = versions.filter((v) => {
      if (v.datasetId) return v.datasetId !== datasetId
      return true
    })
    await replaceDatasetVersions(remainingVersions)
  } catch (error) {
    console.error("删除版本数据失败:", error)
  }
}

export const useDatasetStore = create<DatasetStore>((set, get) => ({
  datasets: [],
  isLoading: false,
  error: null,

  fetchDatasets: async () => {
    set({ isLoading: true, error: null })
    try {
      const datasets = await getDatasets()
      set({ datasets, isLoading: false })
    } catch (error) {
      console.error("Failed to load datasets:", error)
      set({
        error: error instanceof Error ? error.message : "Failed to load datasets",
        isLoading: false,
      })
    }
  },

  addDataset: (dataset) => {
    set((state) => ({ datasets: [dataset, ...state.datasets] }))
  },

  updateDataset: (datasetId, updates) => {
    set((state) => ({
      datasets: state.datasets.map((d) => (d.id === datasetId ? { ...d, ...updates } : d)),
    }))
  },

  deleteDataset: async (datasetId: string) => {
    if (!confirm("确定要删除该数据集吗？此操作不可恢复。")) return

    const { datasets } = get()
    const datasetToDelete = datasets.find((d) => d.id === datasetId)
    if (!datasetToDelete) return

    try {
      if (datasetToDelete.uploadType === "local") {
        try {
          await deleteLocalUploadFiles(datasetToDelete, datasetId)
        } catch (s3Error) {
          console.error("删除S3文件时出错:", s3Error)
          const errorMessage = s3Error instanceof Error ? s3Error.message : "未知错误"
          alert(`删除S3文件时出错: ${errorMessage}\n\n数据集信息已从列表中移除，但S3文件可能未完全删除，请手动检查。`)
        }
      } else if (datasetToDelete.uploadType === "link") {
        await deleteLinkRepoAndVersions(datasetToDelete, datasetId)
      }

      const updatedDatasets = datasets.filter((d) => d.id !== datasetId)
      set({ datasets: updatedDatasets })
      await replaceDatasets(updatedDatasets)
    } catch (error) {
      console.error("删除数据集失败:", error)
      if (error instanceof Error) {
        console.error("错误详情:", error.message, error.stack)
      }
      alert("删除数据集失败，请重试")
      try {
        const items = await getDatasets()
        set({ datasets: items })
      } catch (e) {
        console.error("Failed to reload datasets:", e)
      }
    }
  },
}))
