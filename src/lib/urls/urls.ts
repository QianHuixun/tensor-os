
const baseUrl = process.env.NEXT_PUBLIC_GITEA_BASE_URL ?? '';

const giteaEndpoint = process.env.NEXT_PUBLIC_GITEA_API_URL ?? '';

/**
 * 获取应用的 base URL（用于 Better Auth 等）
 * 在客户端使用 window.location.origin，在服务端使用环境变量或默认值
 */
export function getBaseUrl(): string {
  // 客户端环境：使用 window.location.origin
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  
  // 服务端环境：使用环境变量或默认值
  // 优先使用 NEXT_PUBLIC_BASE_URL，如果没有则尝试从其他环境变量推断
  const envBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
                     process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 
                     process.env.NEXT_PUBLIC_APP_URL || 
                     'http://localhost:3000';
  
  return envBaseUrl;
}

export function getGiteaEndpoint(): string {
  // 添加详细的日志输出
  if (typeof window !== "undefined") {
    // 客户端环境
    console.log("🔍 [客户端] getGiteaEndpoint() 被调用")
    console.log("📦 giteaEndpoint 值:", giteaEndpoint || "(空字符串)")
    console.log("🌐 process.env.NEXT_PUBLIC_GITEA_API_URL:", process.env.NEXT_PUBLIC_GITEA_API_URL || "(未设置)")
  } 
  return giteaEndpoint;
}