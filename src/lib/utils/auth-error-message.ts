type AuthErrorLike = {
  code?: unknown
  message?: unknown
  status?: unknown
}

const AUTH_ERROR_CODE_MAP: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "邮箱或密码错误",
  INVALID_PASSWORD: "邮箱或密码错误",
  USER_NOT_FOUND: "账号不存在，请先注册",
  EMAIL_NOT_VERIFIED: "邮箱尚未验证，请先完成验证",
  EMAIL_ALREADY_EXISTS: "该邮箱已注册，请直接登录",
  USER_ALREADY_EXISTS: "该账号已存在，请直接登录",
  TOO_MANY_REQUESTS: "请求过于频繁，请稍后再试",
}

const AUTH_ERROR_MESSAGE_MAP: Array<{ keyword: string; message: string }> = [
  { keyword: "invalid email or password", message: "邮箱或密码错误" },
  { keyword: "invalid credentials", message: "邮箱或密码错误" },
  { keyword: "incorrect password", message: "邮箱或密码错误" },
  { keyword: "user not found", message: "账号不存在，请先注册" },
  { keyword: "email already exists", message: "该邮箱已注册，请直接登录" },
  { keyword: "already registered", message: "该邮箱已注册，请直接登录" },
  { keyword: "password should be at least", message: "密码长度不足，请至少输入 8 位" },
  { keyword: "password must be at least", message: "密码长度不足，请至少输入 8 位" },
  { keyword: "too many requests", message: "请求过于频繁，请稍后再试" },
  { keyword: "network error", message: "网络异常，请检查连接后重试" },
  { keyword: "failed to fetch", message: "网络异常，请检查连接后重试" },
  { keyword: "fetch failed", message: "网络异常，请检查连接后重试" },
  { keyword: "origin is not trusted", message: "请求来源不受信任，请刷新页面后重试" },
]

function pickString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function resolveByMessage(rawMessage?: string): string | undefined {
  if (!rawMessage) {
    return undefined
  }

  const normalized = rawMessage.toLowerCase()
  const matched = AUTH_ERROR_MESSAGE_MAP.find((item) => normalized.includes(item.keyword))
  return matched?.message
}

function resolveByStatus(status: unknown): string | undefined {
  if (status === 429) {
    return "请求过于频繁，请稍后再试"
  }
  if (status === 401 || status === 403) {
    return "账号认证失败，请重新登录"
  }
  return undefined
}

export function getAuthErrorMessage(error: unknown, fallbackMessage: string): string {
  if (!error) {
    return fallbackMessage
  }

  if (typeof error === "string") {
    return resolveByMessage(error) ?? error
  }

  if (!(error instanceof Error) && typeof error !== "object") {
    return fallbackMessage
  }

  const authError = error as AuthErrorLike
  const code = pickString(authError.code)
  const message = pickString(authError.message) ?? (error instanceof Error ? error.message : undefined)

  if (code && AUTH_ERROR_CODE_MAP[code]) {
    return AUTH_ERROR_CODE_MAP[code]
  }

  return resolveByMessage(message) ?? resolveByStatus(authError.status) ?? message ?? fallbackMessage
}
