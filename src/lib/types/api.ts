/**
 * API 相关类型定义
 */
export interface ErrorResponseData {
  message?: string
  error?: string
}

export interface ExecError extends Error {
  stdout?: string
  stderr?: string
  code?: string | number
}

export type ExecResult = {
  stdout: string
  stderr: string
}

export type UnknownRecord = Record<string, unknown>
