import { create } from "zustand"
import type { DatasetVersionStore } from "@/src/lib/types/stores"
import { getDatasetVersions, replaceDatasetVersions } from "@/src/services/metadata"

export const useDatasetVersionStore = create<DatasetVersionStore>((set, get) => ({
  versions: [],
  isLoading: false,
  error: null,

  fetchVersions: async () => {
    set({ isLoading: true, error: null })
    try {
      const versions = await getDatasetVersions()
      set({ versions, isLoading: false })
    } catch (error) {
      console.error("Failed to load dataset versions:", error)
      set({
        error: error instanceof Error ? error.message : "Failed to load versions",
        isLoading: false,
      })
    }
  },

  getVersionsByDatasetId: (datasetId: string) => {
    return get().versions.filter((v) => v.datasetId === datasetId)
  },

  addVersion: (version) => {
    set((state) => ({ versions: [...state.versions, version] }))
  },

  deleteVersionsByDatasetId: async (datasetId: string) => {
    const { versions } = get()
    const remaining = versions.filter((v) => v.datasetId !== datasetId)
    set({ versions: remaining })
    await replaceDatasetVersions(remaining)
  },

  replaceAllVersions: (versions) => {
    set({ versions })
  },
}))
