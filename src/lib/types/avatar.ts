export interface AvatarResponse {
  image: string | null
  repaired?: boolean
}

export interface AvatarErrorResponse {
  error: string
}

export interface AvatarStore {
  imageUrl: string | null
  isLoading: boolean
  isUploading: boolean
  error: string | null
  fetchAvatar: () => Promise<void>
  uploadAvatar: (file: File) => Promise<void>
  removeAvatar: () => Promise<void>
  clearError: () => void
}
