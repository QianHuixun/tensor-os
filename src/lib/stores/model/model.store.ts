import { create } from "zustand"
import type { ModelStore } from "@/src/lib/types/stores"
import { getModels, replaceModels } from "@/src/services/metadata"
import { S3Provider } from "@/src/app/storage/provider/s3"
import { getStorageConfig } from "@/src/app/storage/config/storageconfig"

export const useModelStore = create<ModelStore>((set, get) => ({
  models: [],
  isLoading: false,
  error: null,

  fetchModels: async () => {
    set({ isLoading: true, error: null })
    try {
      const models = await getModels()
      set({ models, isLoading: false })
    } catch (error) {
      console.error("Failed to load models:", error)
      set({
        error: error instanceof Error ? error.message : "Failed to load models",
        isLoading: false,
        models: [],
      })
    }
  },

  addModel: (model) => {
    set((state) => ({ models: [...state.models, model] }))
  },

  deleteModel: async (modelId: string) => {
    const { models } = get()
    const modelToDelete = models.find((m) => m.id === modelId)
    if (!modelToDelete) return

    const updatedModels = models.filter((m) => m.id !== modelId)
    set({ models: updatedModels })

    try {
      await replaceModels(updatedModels)

      if (modelToDelete.uploadType === "local") {
        try {
          const storageConfig = getStorageConfig()
          const s3Provider = new S3Provider(storageConfig)

          if (modelToDelete.uploadMode === "folder" && modelToDelete.files && modelToDelete.files.length > 0) {
            await Promise.all(
              modelToDelete.files.map(async (file) => {
                try {
                  await s3Provider.deleteFile(file.fileKey)
                } catch (error) {
                  console.error(`删除文件失败 ${file.fileKey}:`, error)
                }
              })
            )
          } else if (modelToDelete.fileKey) {
            await s3Provider.deleteFile(modelToDelete.fileKey)
          }
        } catch (s3Error) {
          console.error("删除 S3 文件失败:", s3Error)
        }
      }

      if (modelToDelete.uploadType === "link" && modelToDelete.giteaRepo) {
        try {
          const { giteaService } = await import("@/src/services/gitea")
          const { owner, repo } = modelToDelete.giteaRepo
          if (owner && repo) {
            await giteaService.deleteRepository(owner, repo)
          }
        } catch (giteaError) {
          console.error("删除 Gitea 仓库失败:", giteaError)
        }
      }
    } catch (error) {
      console.error("删除模型失败:", error)
      // Rollback
      try {
        const modelData = await getModels()
        set({ models: modelData })
      } catch (reloadError) {
        console.error("重新加载模型列表失败:", reloadError)
      }
      alert("删除模型失败，请重试")
    }
  },

  getModelById: (modelId: string) => {
    return get().models.find((m) => m.id === modelId)
  },
}))
