
const baseUrl = process.env.NEXT_PUBLIC_GITEA_BASE_URL ?? '';

const giteaEndpoint = process.env.NEXT_PUBLIC_GITEA_API_URL ?? '';

export function getBaseUrl(): string {
  return baseUrl;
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