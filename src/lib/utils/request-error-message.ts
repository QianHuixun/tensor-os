import axios from "axios"

type ErrorPayload = {
  error?: unknown
  message?: unknown
  detail?: unknown
}

const STATUS_MESSAGE_MAP: Record<number, string> = {
  400: "请求参数错误，请检查后重试",
  401: "登录已失效，请重新登录",
  403: "没有权限执行该操作",
  404: "请求的资源不存在",
  409: "数据冲突，请刷新后重试",
  413: "上传内容过大，请压缩后重试",
  422: "提交内容校验失败，请检查输入",
  429: "请求过于频繁，请稍后再试",
  500: "服务器开小差了，请稍后再试",
  502: "服务暂时不可用，请稍后再试",
  503: "服务暂时不可用，请稍后再试",
  504: "服务响应超时，请稍后再试",
}

const KEYWORD_MESSAGE_MAP: Array<{ keyword: string; message: string }> = [
  { keyword: "network error", message: "网络异常，请检查连接后重试" },
  { keyword: "failed to fetch", message: "网络异常，请检查连接后重试" },
  { keyword: "fetch failed", message: "网络异常，请检查连接后重试" },
  { keyword: "timeout", message: "请求超时，请稍后再试" },
  { keyword: "origin is not trusted", message: "请求来源不受信任，请刷新页面后重试" },
]

function pickString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function resolvePayloadMessage(payload: unknown): string | undefined {
  if (!payload) {
    return undefined
  }

  if (typeof payload === "string") {
    return pickString(payload)
  }

  if (typeof payload !== "object") {
    return undefined
  }

  const data = payload as ErrorPayload
  return pickString(data.message) ?? pickString(data.error) ?? pickString(data.detail)
}

function resolveByKeyword(rawMessage?: string): string | undefined {
  const source = pickString(rawMessage)
  if (!source) {
    return undefined
  }

  const normalized = source.toLowerCase()
  const matched = KEYWORD_MESSAGE_MAP.find((item) => normalized.includes(item.keyword))
  return matched?.message
}

function resolveByStatus(status: unknown): string | undefined {
  if (typeof status !== "number") {
    return undefined
  }
  return STATUS_MESSAGE_MAP[status]
}

export function getRequestErrorMessage(error: unknown, fallbackMessage = "请求失败，请稍后重试"): string {
  if (!error) {
    return fallbackMessage
  }

  if (typeof error === "string") {
    return resolveByKeyword(error) ?? error
  }

  if (axios.isAxiosError(error)) {
    const payloadMessage = resolvePayloadMessage(error.response?.data)
    const keywordMessage = resolveByKeyword(payloadMessage ?? error.message)
    const statusMessage = resolveByStatus(error.response?.status)
    return keywordMessage ?? statusMessage ?? payloadMessage ?? pickString(error.message) ?? fallbackMessage
  }

  if (error instanceof Error) {
    return resolveByKeyword(error.message) ?? pickString(error.message) ?? fallbackMessage
  }

  if (typeof error === "object") {
    const payloadMessage = resolvePayloadMessage(error)
    return resolveByKeyword(payloadMessage) ?? payloadMessage ?? fallbackMessage
  }

  return fallbackMessage
}
