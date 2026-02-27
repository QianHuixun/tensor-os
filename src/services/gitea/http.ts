import { api } from "@/src/lib/request/axios"
import { apiClient } from "@/src/lib/request/api"
import type { Method } from "axios"
import { getGiteaEndpoint } from "@/src/lib/urls/urls"
import { getToken } from "@/src/services/auth"
import { getRequestErrorMessage } from "@/src/lib/utils/request-error-message"

/**
 * 是否使用代理模式（通过 Next.js API 路由）
 * 用于解决 CORS 跨域问题
 */
export const USE_PROXY = typeof window !== "undefined" // 客户端使用代理，服务端直接调用

/**
 * 通过代理调用 Gitea API
 */
import type { ErrorResponseData } from "@/src/lib/types/api"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const getErrorDetails = (error: unknown) => {
  const message = error instanceof Error ? error.message : "未知错误"
  if (!isRecord(error)) {
    return { message }
  }
  const response = isRecord(error.response) ? error.response : undefined
  if (!response) {
    return { message }
  }
  const status = typeof response.status === "number" ? response.status : undefined
  const statusText = typeof response.statusText === "string" ? response.statusText : undefined
  const data = isRecord(response.data)
    ? (response.data as ErrorResponseData)
    : typeof response.data === "string"
    ? { message: response.data }
    : { message }
  return { message, status, statusText, data }
}

export async function proxyRequest<T = unknown>(
  method: Method,
  path: string,
  data?: unknown
): Promise<T | undefined> {
  const url = `/api/gitea/proxy?path=${encodeURIComponent(path)}`

  try {
    const response = await apiClient.request<T>({
      method,
      url,
      data: data ? data : undefined,
    })

    // DELETE 请求可能返回 204 No Content，没有响应体
    if (method === "DELETE" && response.status === 204) {
      return
    }

    if (response.status === 204) {
      return
    }

    return response.data || ({} as T)
  } catch (error: unknown) {
    const details = getErrorDetails(error)
    const friendlyMessage = getRequestErrorMessage(error, "请求失败，请稍后重试")
    if (method === "DELETE" && details.status === 204) {
      return
    }

    throw new Error(friendlyMessage)
  }
}

export function requireGiteaEndpoint(): string {
  const giteaEndpoint = getGiteaEndpoint()
  if (!giteaEndpoint) {
    throw new Error(
      "Gitea API 地址未配置。请在环境变量中设置 NEXT_PUBLIC_GITEA_API_URL（例如：https://gitea.example.com）"
    )
  }

  return giteaEndpoint
}

export function requireToken(): string {
  const token = getToken()
  if (!token) {
    throw new Error(
      "Gitea Access Token 未配置。请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN 或使用 setToken() 设置"
    )
  }

  return token
}

export { api }
