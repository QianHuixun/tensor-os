import s3mini from 's3mini';
import { storageConfig } from '../config/storageconfig';
import {
  ConfigurationError,
  type StorageConfig,
  StorageError,
  type StorageProvider,
  UploadError,
  type UploadFileParams,
  type UploadFileResult,
} from '@/src/lib/types/storage';
import { apiClient } from '@/src/lib/request/api';

const INVALID_STORAGE_SEGMENT_CHARS = /[<>:"|?*\u0000-\u001f]/g

function sanitizeStorageSegment(segment: string): string {
  const trimmed = segment.trim()
  if (!trimmed) {
    return "_"
  }

  return trimmed.replace(INVALID_STORAGE_SEGMENT_CHARS, "_")
}

function normalizeStoragePath(path: string, label: string): string {
  const normalized = path.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
  const parts = normalized.split("/").filter(Boolean)

  if (parts.length === 0) {
    throw new UploadError(`${label} 不能为空`)
  }

  const sanitizedParts = parts.map((part) => {
    if (part === "." || part === "..") {
      throw new UploadError(`${label} 包含非法路径片段`)
    }

    return sanitizeStorageSegment(part)
  })

  return sanitizedParts.join("/")
}

/**
 * Generate a UUID that works in both browser and Node.js environments
 */
function generateUUID(): string {
  // Try to use browser's crypto.randomUUID() if available (most modern browsers)
  if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  
  // Try to use global crypto.randomUUID() if available (Node.js 14.17+ or browser with global crypto)
  const globalCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (globalCrypto && typeof globalCrypto.randomUUID === 'function') {
    return globalCrypto.randomUUID();
  }
  
  // Fallback: generate a UUID v4 using crypto.getRandomValues for better randomness
  const pattern = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  let uuid = '';
  
  // Use crypto.getRandomValues if available for better randomness
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const randomValues = new Uint8Array(16);
    window.crypto.getRandomValues(randomValues);
    
    uuid = pattern.replace(/[xy]/g, (c, i) => {
      const r = randomValues[i] % 16;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  } else {
    // Final fallback: use Math.random (less secure but works everywhere)
    uuid = pattern.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
  
  return uuid;
}

/**
 * Amazon S3 storage provider implementation using s3mini
 *
 * docs:
 * https://mksaas.com/docs/storage
 *
 * This provider works with Amazon S3 and compatible services like Cloudflare R2
 * using s3mini for better Cloudflare Workers compatibility
 * https://github.com/good-lly/s3mini
 * https://developers.cloudflare.com/r2/
 */
//S3Provider 类实现了 StorageProvider 接口，表示这是一个存储提供商，专门用于与 S3 存储进行交互。
export class S3Provider implements StorageProvider {
//config：存储配置对象，用于提供 S3 连接所需的参数。
  private config: StorageConfig;
//s3Client：存储 s3mini 实例，延迟初始化。
  private s3Client: s3mini | null = null;

//构造函数接受一个 config 参数，如果没有传入，则使用默认的 storageConfig 配置。  
  constructor(config: StorageConfig = storageConfig) {
    this.config = config;
  }

  /**
   * Get the provider name
   */
  public getProviderName(): string {
    return 'S3';
  }

  /**
   * Get the S3 client instance
   */
  private getS3Client(): s3mini {
    if (this.s3Client) {
      return this.s3Client;
    }

    const { region, endpoint, accessKeyId, secretAccessKey, bucketName } =
      this.config;

    if (!region) {
      throw new ConfigurationError('Storage region is not configured');
    }

    if (!accessKeyId || !secretAccessKey) {
      throw new ConfigurationError('Storage credentials are not configured');
    }

    if (!endpoint) {
      throw new ConfigurationError('Storage endpoint is required for s3mini');
    }

    if (!bucketName) {
      throw new ConfigurationError('Storage bucket name is not configured');
    }

    // s3mini client configuration
    // The bucket name needs to be included in the endpoint URL for s3mini
    const endpointWithBucket = `${endpoint.replace(/\/$/, '')}/${bucketName}`;

    this.s3Client = new s3mini({
      accessKeyId,
      secretAccessKey,
      endpoint: endpointWithBucket,
      region,
    });

    return this.s3Client;
  }

  /**
   * Generate a unique filename with the original extension
   */
//接收原始文件名，生成一个包含 UUID 的唯一文件名，并保留文件的扩展名。
  private generateUniqueFilename(originalFilename: string): string {
    const extension = originalFilename.split('.').pop() || '';
    const uuid = generateUUID();
    return `${uuid}${extension ? `.${extension}` : ''}`;
  }

  /**
   * Upload a file to S3
   */
  public async uploadFile(params: UploadFileParams): Promise<UploadFileResult> {
    try {
      const { file, filename, contentType, folder } = params;
      const s3 = this.getS3Client();
      const { bucketName } = this.config;

      // 如果 filename 包含路径分隔符，说明是完整的相对路径，直接使用
      // 否则生成唯一文件名
      let finalFilename: string;
      if (filename.includes('/') || filename.includes('\\')) {
        // 保留原始路径和文件名
        finalFilename = normalizeStoragePath(filename, "文件路径");
      } else {
        // 单个文件，生成唯一文件名
        finalFilename = this.generateUniqueFilename(filename);
      }
      
      const normalizedFolder = folder ? normalizeStoragePath(folder, "存储目录") : "";
      const key = normalizedFolder ? `${normalizedFolder}/${finalFilename}` : finalFilename;

      // Convert Blob to Buffer if needed
      let fileContent: Buffer | string;
      if (file instanceof Blob) {
        fileContent = Buffer.from(await file.arrayBuffer());
      } else {
        fileContent = file;
      }

      // Upload the file using s3mini
      const response = await s3.putObject(key, fileContent, contentType);

      if (!response.ok) {
        throw new UploadError(`Failed to upload file: ${response.statusText}`);
      }

      // Generate the URL
      const { publicUrl, endpoint } = this.config;
      let url: string;

      if (publicUrl) {
        // Use custom domain if provided
        url = `${publicUrl.replace(/\/$/, '')}/${key}`;
        console.log('uploadFile, public url', url);
      } else {
        // For s3mini, we construct the URL manually
        // Include bucket name in the URL path
        const baseUrl = endpoint?.replace(/\/$/, '') || '';
        url = `${baseUrl}/${bucketName}/${key}`;
        console.log('uploadFile, constructed url', url);
      }

      return { url, key };
    } catch (error) {
      if (error instanceof ConfigurationError) {
        console.error('uploadFile, configuration error', error);
        throw error;
      }

      const message =
        error instanceof Error
          ? error.message
          : 'Unknown error occurred during file upload';
      console.error('uploadFile, error', message);
      throw new UploadError(message);
    }
  }

  /**
   * Resolve an object key from a public file URL
   */
  public resolveKeyFromUrl(fileUrl: string): string | null {
    const sanitizedFileUrl = fileUrl.split('?')[0]?.split('#')[0] ?? ''
    const normalizedFileUrl = sanitizedFileUrl.replace(/\/$/, '')
    const { publicUrl, endpoint, bucketName } = this.config

    if (publicUrl) {
      const normalizedPublicUrl = publicUrl.replace(/\/$/, '')
      const publicPrefix = `${normalizedPublicUrl}/`
      if (normalizedFileUrl.startsWith(publicPrefix)) {
        return decodeURIComponent(normalizedFileUrl.slice(publicPrefix.length))
      }
    }

    if (endpoint && bucketName) {
      const normalizedEndpoint = endpoint.replace(/\/$/, '')
      const endpointPrefix = `${normalizedEndpoint}/${bucketName}/`
      if (normalizedFileUrl.startsWith(endpointPrefix)) {
        return decodeURIComponent(normalizedFileUrl.slice(endpointPrefix.length))
      }
    }

    return null
  }

  /**
   * Check whether an object exists in S3
   */
  public async fileExists(key: string): Promise<boolean> {
    try {
      const s3 = this.getS3Client()
      type S3MiniWithObjectExists = s3mini & {
        objectExists?: (objectKey: string) => Promise<number | boolean | null>
      }

      const s3WithObjectExists = s3 as S3MiniWithObjectExists

      if (typeof s3WithObjectExists.objectExists === 'function') {
        const existsResult = await s3WithObjectExists.objectExists(key)
        if (existsResult === true || existsResult === 200) {
          return true
        }
        if (existsResult === false || existsResult === 404) {
          return false
        }
        // Null usually means conditional HEAD status; treat as exists to avoid accidental DB cleanup.
        return true
      }

      return true
    } catch (error) {
      console.warn('fileExists, failed to check object existence', error)
      return true
    }
  }

  /**
   * Get binary file content from S3 using object key
   */
  public async getFileArrayBufferByKey(fileKey: string): Promise<ArrayBuffer> {
    try {
      const s3 = this.getS3Client()
      type S3MiniWithGetObjectArrayBuffer = s3mini & {
        getObjectArrayBuffer?: (key: string) => Promise<ArrayBuffer | null>
      }
      const s3WithArrayBuffer = s3 as S3MiniWithGetObjectArrayBuffer
      if (typeof s3WithArrayBuffer.getObjectArrayBuffer !== 'function') {
        throw new StorageError('S3 client does not support getObjectArrayBuffer')
      }

      const content = await s3WithArrayBuffer.getObjectArrayBuffer(fileKey)
      if (content === null) {
        throw new StorageError('File content is null')
      }

      return content
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown error occurred while getting binary file content'
      console.error('getFileArrayBufferByKey, error', message)
      throw new StorageError(message)
    }
  }

  /**
   * Delete a file from S3
   */
  public async deleteFile(key: string): Promise<void> {
    try {
      const s3 = this.getS3Client();
      const wasDeleted = await s3.deleteObject(key);

      if (!wasDeleted) {
        const errorMsg = `File with key ${key} was not found or could not be deleted`;
        throw new StorageError(errorMsg);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown error occurred during file deletion';
      console.error('deleteFile, error:', message);
      console.error('deleteFile, key:', key);
      if (error instanceof Error && error.stack) {
        console.error('deleteFile, stack:', error.stack);
      }
      throw new StorageError(message);
    }
  }

  /**
   * Get file content from S3 using file URL
   */
  public async getFileContent(fileUrl: string): Promise<string> {
    try {
      const response = await apiClient.get(fileUrl, {
        responseType: 'text',
      });

      return response.data;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown error occurred while getting file content';
      console.error('getFileContent, error', message);
      throw new StorageError(message);
    }
  }

  /**
   * Get file content from S3 using file key (with authentication)
   */
  public async getFileContentByKey(fileKey: string): Promise<string> {
    try {
      const s3 = this.getS3Client();
      type S3MiniWithGetObject = s3mini & { getObject?: (key: string) => Promise<string | null> };
      const s3WithGetObject = s3 as S3MiniWithGetObject;
      if (typeof s3WithGetObject.getObject !== 'function') {
        throw new StorageError('S3 client does not support getObject');
      }
      const content = await s3WithGetObject.getObject(fileKey);
      
      if (content === null) {
        throw new StorageError('File content is null');
      }

      return content;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown error occurred while getting file content';
      console.error('getFileContentByKey, error', message);
      throw new StorageError(message);
    }
  }
}
