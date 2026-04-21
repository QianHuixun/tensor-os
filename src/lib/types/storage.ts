/**
 * 存储相关类型定义
 */
export interface StorageConfig {
  region: string
  endpoint?: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  publicUrl?: string
  forcePathStyle?: boolean
}

export interface UploadFileParams {
  file: Buffer | Blob
  filename: string
  contentType: string
  folder?: string
}

export interface UploadFileResult {
  url: string
  key: string
}

export interface StorageProvider {
  /**
   * Upload a file to storage
   */
  uploadFile(params: UploadFileParams): Promise<UploadFileResult>

  /**
   * Delete a file from storage
   */
  deleteFile(key: string): Promise<void>

  /**
   * Get the provider's name
   */
  getProviderName(): string
}

/**
 * Storage provider error types
 */
export class StorageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StorageError'
  }
}

export class ConfigurationError extends StorageError {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigurationError'
  }
}

export class UploadError extends StorageError {
  constructor(message: string) {
    super(message)
    this.name = 'UploadError'
  }
}
