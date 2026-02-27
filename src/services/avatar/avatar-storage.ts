import { getStorageConfig } from "@/src/app/storage/config/storageconfig"
import { S3Provider } from "@/src/app/storage/provider/s3"

export const AVATAR_FILE_SIZE_LIMIT_BYTES = 5 * 1024 * 1024
export const AVATAR_FILE_TYPE_PREFIX = "image/"
export const AVATAR_UPLOAD_FOLDER = "avatars"
export const AVATAR_FILE_PROXY_PATH = "/api/user/avatar/file"

export function buildAvatarFolder(userId: string): string {
  return `${AVATAR_UPLOAD_FOLDER}/${userId}`
}

export function createAvatarStorageProvider(): S3Provider {
  return new S3Provider(getStorageConfig())
}

export function resolveAvatarKey(imageUrl: string, provider: S3Provider): string | null {
  return provider.resolveKeyFromUrl(imageUrl)
}

export function buildAvatarFileProxyUrl(key: string): string {
  return `${AVATAR_FILE_PROXY_PATH}?key=${encodeURIComponent(key)}`
}
