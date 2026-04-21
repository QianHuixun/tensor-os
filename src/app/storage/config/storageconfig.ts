import type { StorageConfig } from '@/src/lib/types/storage';

/**
 * Get storage configuration from environment variables
 * 
 * Supports both server-side (process.env) and client-side (NEXT_PUBLIC_ prefix) variables
 * In Next.js, client components can only access NEXT_PUBLIC_ prefixed variables
 */
export function getStorageConfig(): StorageConfig {
  // Check if we're in a browser environment (client-side)
  const isClient = typeof window !== 'undefined';
  
  // For client-side, use NEXT_PUBLIC_ prefixed variables
  // For server-side, try NEXT_PUBLIC_ first, then fallback to regular env vars
  const getEnv = (key: string, publicKey: string, isCredential: boolean = false): string | undefined => {
    // Always try NEXT_PUBLIC_ first (works in both client and server)
    const publicValue = process.env[publicKey as keyof NodeJS.ProcessEnv];
    if (publicValue) {
      // Check if it's a placeholder value (for credentials)
      if (isCredential && (publicValue === 'your-access-key-id' || publicValue === 'your-secret-access-key')) {
        return undefined; // Use default instead of placeholder
      }
      return publicValue;
    }
    
    // For server-side only, also try regular env vars
    if (!isClient) {
      const serverValue = process.env[key];
      if (serverValue) {
        // Check if it's a placeholder value (for credentials)
        if (isCredential && (serverValue === 'your-access-key-id' || serverValue === 'your-secret-access-key')) {
          return undefined; // Use default instead of placeholder
        }
        return serverValue;
      }
    }
    
    return undefined;
  };

  // Get configuration from environment variables
  // 从环境变量获取配置
  const region = process.env.NEXT_PUBLIC_STORAGE_REGION || 'auto';
  const endpoint = process.env.NEXT_PUBLIC_STORAGE_ENDPOINT;
  const accessKeyId = process.env.NEXT_PUBLIC_STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.NEXT_PUBLIC_STORAGE_SECRET_ACCESS_KEY;
  const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET_NAME;

  // Validate required credentials
  // 验证必需的凭证
  if (!accessKeyId || !secretAccessKey) {
    const errorMessage = isClient
      ? 'Storage credentials are not configured. Please set NEXT_PUBLIC_STORAGE_ACCESS_KEY_ID and NEXT_PUBLIC_STORAGE_SECRET_ACCESS_KEY in your .env.local file.'
      : 'Storage credentials are not configured. Please set STORAGE_ACCESS_KEY_ID and STORAGE_SECRET_ACCESS_KEY (or NEXT_PUBLIC_* variants) in your environment variables.';
    
    throw new Error(errorMessage);
  }

  if (!endpoint) {
    throw new Error(
      isClient
        ? 'Storage endpoint is not configured. Please set NEXT_PUBLIC_STORAGE_ENDPOINT in your .env.local file.'
        : 'Storage endpoint is not configured. Please set STORAGE_ENDPOINT (or NEXT_PUBLIC_STORAGE_ENDPOINT) in your environment variables.'
    );
  }

  if (!bucketName) {
    throw new Error(
      isClient
        ? 'Storage bucket name is not configured. Please set NEXT_PUBLIC_STORAGE_BUCKET_NAME in your .env.local file.'
        : 'Storage bucket name is not configured. Please set STORAGE_BUCKET_NAME (or NEXT_PUBLIC_STORAGE_BUCKET_NAME) in your environment variables.'
    );
  }

  return {
    region,
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl: getEnv('STORAGE_PUBLIC_URL', 'NEXT_PUBLIC_STORAGE_PUBLIC_URL'),
    forcePathStyle: getEnv('STORAGE_FORCE_PATH_STYLE', 'NEXT_PUBLIC_STORAGE_FORCE_PATH_STYLE') !== 'false',
  };
}

/**
 * Default storage configuration
 *  * @deprecated Use getStorageConfig() instead for better client/server compatibility
 */
export const storageConfig: StorageConfig = getStorageConfig();
