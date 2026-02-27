import { create } from "zustand"
import { apiClient } from "@/src/lib/request/api"
import type { AvatarResponse, AvatarStore } from "@/src/lib/types/avatar"
import { getRequestErrorMessage } from "@/src/lib/utils/request-error-message"

const AVATAR_API_ENDPOINT = "/api/user/avatar"

export const useUserAvatarStore = create<AvatarStore>((set) => ({
  imageUrl: null,
  isLoading: false,
  isUploading: false,
  error: null,

  fetchAvatar: async () => {
    set({ isLoading: true, error: null })

    try {
      const response = await apiClient.get<AvatarResponse>(AVATAR_API_ENDPOINT)
      set({
        imageUrl: response.data.image ?? null,
        isLoading: false,
      })
    } catch (error) {
      set({
        isLoading: false,
        error: getRequestErrorMessage(error, "获取头像失败"),
      })
    }
  },

  uploadAvatar: async (file: File) => {
    set({ isUploading: true, error: null })

    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await apiClient.put<AvatarResponse>(AVATAR_API_ENDPOINT, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      set({
        imageUrl: response.data.image ?? null,
        isUploading: false,
      })
    } catch (error) {
      set({
        isUploading: false,
        error: getRequestErrorMessage(error, "上传头像失败"),
      })
      throw error
    }
  },

  removeAvatar: async () => {
    set({ isUploading: true, error: null })

    try {
      const response = await apiClient.delete<AvatarResponse>(AVATAR_API_ENDPOINT)
      set({
        imageUrl: response.data.image ?? null,
        isUploading: false,
      })
    } catch (error) {
      set({
        isUploading: false,
        error: getRequestErrorMessage(error, "删除头像失败"),
      })
      throw error
    }
  },

  clearError: () => {
    set({ error: null })
  },
}))
