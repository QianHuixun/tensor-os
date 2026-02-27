import { create } from "zustand"
import type { CreateDatasetFormStore } from "@/src/lib/types/stores"

const initialState = {
  datasetName: "",
  description: "",
  dataUsage: "fineTuning" as const,
  dataFormat: "textGeneration" as const,
  textGenerationType: "sft" as const,
  visualUnderstandingType: "sft" as const,
  vectorizationType: "sft" as const,
  version: "V1",
  uploadType: null as "local" | "link" | null,
  publicLink: "",
  isUploading: false,
  showProgressDialog: false,
  uploadProgress: 0,
  currentFile: "",
  uploadedCount: 0,
}

export const useCreateDatasetFormStore = create<CreateDatasetFormStore>((set) => ({
  ...initialState,

  setDatasetName: (name) => set({ datasetName: name }),
  setDescription: (description) => set({ description }),
  setDataUsage: (usage) => set({ dataUsage: usage }),
  setDataFormat: (format) => set({ dataFormat: format }),
  setTextGenerationType: (type) => set({ textGenerationType: type }),
  setVisualUnderstandingType: (type) => set({ visualUnderstandingType: type }),
  setVectorizationType: (type) => set({ vectorizationType: type }),
  setVersion: (version) => set({ version }),
  setUploadType: (type) => set({ uploadType: type }),
  setPublicLink: (link) => set({ publicLink: link }),
  setIsUploading: (isUploading) => set({ isUploading }),
  setShowProgressDialog: (show) => set({ showProgressDialog: show }),
  setUploadProgress: (progress) => set({ uploadProgress: progress }),
  setCurrentFile: (file) => set({ currentFile: file }),
  setUploadedCount: (count) => set({ uploadedCount: count }),

  handleDataFormatChange: (format) => {
    set({
      dataFormat: format,
      ...(format === "textGeneration" && { textGenerationType: "sft" as const }),
      ...(format === "visualUnderstanding" && { visualUnderstandingType: "sft" as const }),
      ...(format === "vectorization" && { vectorizationType: "sft" as const }),
    })
  },

  reset: () => set(initialState),
}))
