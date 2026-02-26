import { apiClient } from "@/src/lib/request/api"
import { proxyRequest, USE_PROXY, api } from "@/src/services/gitea/http"
import type { RepoContentFile, RepoContentDir } from "@/src/lib/types/gitea"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const isRepoContentFile = (value: unknown): value is RepoContentFile => {
  if (!isRecord(value)) return false
  return value.type === "file" && typeof value.name === "string" && typeof value.path === "string"
}

const isRepoContentDir = (value: unknown): value is RepoContentDir => {
  if (!isRecord(value)) return false
  return value.type === "dir" && typeof value.name === "string" && typeof value.path === "string"
}

/**
 * 创建或更新文件
 * PUT /api/v1/repos/{owner}/{repo}/contents/{filepath}
 */
export async function createOrUpdateFile(
  owner: string,
  repo: string,
  filepath: string,
  content: string,
  message: string,
  branch?: string
): Promise<{
  content: {
    name: string
    path: string
    sha: string
    size: number
    url: string
    html_url: string
    git_url: string
    download_url: string
    type: string
  }
  commit: {
    sha: string
    url: string
  }
}> {
  if (USE_PROXY) {
    type FileResponse = {
      content: {
        name: string
        path: string
        sha: string
        size: number
        url: string
        html_url: string
        git_url: string
        download_url: string
        type: string
      }
      commit: {
        sha: string
        url: string
      }
    }
    const data = await proxyRequest<FileResponse>("PUT", `/api/v1/repos/${owner}/${repo}/contents/${filepath}`, {
      message,
      content: btoa(unescape(encodeURIComponent(content))),
      branch: branch || "main",
    })
    
    if (!data) {
        throw new Error("Failed to create or update file")
    }
    return data
  }

  const response = await api.put(`/api/v1/repos/${owner}/${repo}/contents/${filepath}`, {
    message,
    content: btoa(unescape(encodeURIComponent(content))),
    branch: branch || "main",
  })
  return response.data
}

/**
 * 使用 Git LFS 上传大文件
 */
export async function uploadFileWithLFS(
  owner: string,
  repo: string,
  filepath: string,
  fileContent: Blob | File,
  message: string,
  branch?: string
): Promise<{
  content: {
    name: string
    path: string
    sha: string
    size: number
    url: string
    html_url: string
    git_url: string
    download_url: string
    type: string
  }
  commit: {
    sha: string
    url: string
  }
}> {
  const base64Content = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const result = reader.result as string
        const base64 = result.split(",")[1]
        if (!base64) {
          reject(new Error("文件读取失败：无法获取 Base64 内容"))
          return
        }
        resolve(base64)
      } catch (error) {
        reject(error)
      }
    }
    reader.onerror = () => reject(new Error("文件读取失败"))
    reader.readAsDataURL(fileContent)
  })

  if (USE_PROXY) {
    type FileResponse = {
      content: {
        name: string
        path: string
        sha: string
        size: number
        url: string
        html_url: string
        git_url: string
        download_url: string
        type: string
      }
      commit: {
        sha: string
        url: string
      }
    }
    const data = await proxyRequest<FileResponse>("PUT", `/api/v1/repos/${owner}/${repo}/contents/${filepath}`, {
      message,
      content: base64Content,
      branch: branch || "main",
    })

    if (!data) {
        throw new Error("Failed to upload file")
    }
    return data
  }

  const response = await api.put(`/api/v1/repos/${owner}/${repo}/contents/${filepath}`, {
    message,
    content: base64Content,
    branch: branch || "main",
  })
  return response.data
}

/**
 * 检查 URL 是否是 Git 仓库链接
 */
export function isGitRepositoryUrl(url: string): boolean {
  return url.endsWith(".git") || url.includes("/.git")
}

/**
 * 从公共链接下载文件
 * 注意：Git 仓库链接不能直接下载，需要使用 Git 客户端
 */
export async function downloadFileFromUrl(url: string): Promise<Blob> {
  if (isGitRepositoryUrl(url)) {
    throw new Error(
      `这是一个 Git 仓库链接，不能直接下载文件。\n` +
        `Git 仓库链接: ${url}\n\n` +
        `请使用以下方式之一：\n` +
        `1. 提供具体的文件下载链接（不是 .git 链接）\n` +
        `2. 或者我们可以在 Gitea 中创建仓库并保存 Git 仓库链接作为源链接`
    )
  }

  if (typeof window !== "undefined") {
    try {
      const response = await apiClient.get(
        `/api/gitea/proxy?path=${encodeURIComponent(url)}&download=true`,
        {
          responseType: "blob",
        }
      )
      return response.data
    } catch (error) {
      console.warn("代理下载失败，尝试直接下载:", error)
    }
  }

  try {
    const response = await apiClient.get(url, {
      responseType: "blob",
    })
    return response.data
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "未知错误"
    throw new Error(`下载文件失败: ${message}`)
  }
}

/**
 * 获取仓库文件/目录内容
 * GET /api/v1/repos/{owner}/{repo}/contents/{filepath}
 */
export async function getRepositoryContents(
  owner: string,
  repo: string,
  filepath: string = "",
  ref?: string
): Promise<unknown> {
  const path = filepath ? `/${encodeURIComponent(filepath)}` : ""
  const refParam = ref ? `?ref=${encodeURIComponent(ref)}` : ""
  const fullPath = `/api/v1/repos/${owner}/${repo}/contents${path}${refParam}`

  if (USE_PROXY) {
    return proxyRequest("GET", fullPath)
  }

  const response = await api.get(fullPath)
  return response.data
}

/**
 * 获取仓库文件内容（文本文件）
 */
export async function getFileContent(
  owner: string,
  repo: string,
  filepath: string,
  ref?: string
): Promise<string> {
  const contents = await getRepositoryContents(owner, repo, filepath, ref)

  if (Array.isArray(contents)) {
    throw new Error(`路径 ${filepath} 是一个目录，不是文件`)
  }

  if (
    contents &&
    typeof contents === "object" &&
    "type" in contents &&
    (contents as { type?: string }).type === "file" &&
    "content" in contents
  ) {
    try {
      const encoded = (contents as { content?: string }).content
      if (!encoded) {
        throw new Error("文件内容为空")
      }
      const decoded = atob(encoded)
      return decoded
    } catch (error) {
      throw new Error(`解码文件内容失败: ${error instanceof Error ? error.message : "未知错误"}`)
    }
  }

  throw new Error(`无法获取文件内容: ${filepath}`)
}

/**
 * 递归获取仓库所有文件
 */
export async function getRepositoryFiles(
  owner: string,
  repo: string,
  ref?: string
): Promise<Array<{
  fileName: string
  filePath: string
  fileSize: number
  fileUrl: string
  fileKey: string
}>> {
  const files: Array<{
    fileName: string
    filePath: string
    fileSize: number
    fileUrl: string
    fileKey: string
  }> = []

  const traverse = async (path: string = "") => {
    try {
      const contents = await getRepositoryContents(owner, repo, path, ref)

      if (!Array.isArray(contents)) {
        if (isRepoContentFile(contents)) {
          files.push({
            fileName: contents.name,
            filePath: contents.path,
            fileSize: contents.size || 0,
            fileUrl: contents.download_url || contents.html_url || "",
            fileKey: contents.path,
          })
        }
        return
      }

      if (Array.isArray(contents)) {
        if (contents.length === 0 && path === "") {
          console.warn("仓库根目录为空，可能是新创建的仓库")
          return
        }

        for (const item of contents) {
          if (isRepoContentFile(item)) {
            files.push({
              fileName: item.name,
              filePath: item.path,
              fileSize: item.size || 0,
              fileUrl: item.download_url || item.html_url || "",
              fileKey: item.path,
            })
          } else if (isRepoContentDir(item)) {
            await traverse(item.path)
          }
        }
      }
    } catch (error) {
      console.error(`遍历路径失败 ${path}:`, error)
      if (path === "") {
        const errorMsg = error instanceof Error ? error.message : String(error)
        if (errorMsg.includes("404") || errorMsg.includes("not found")) {
          console.warn(`无法访问仓库根目录 (分支: ${ref || "未指定"})，可能是分支不存在或仓库为空`)
          if (ref) {
            console.log("尝试不使用分支参数访问...")
            try {
              const contents = await getRepositoryContents(owner, repo, "")
              if (Array.isArray(contents) && contents.length > 0) {
                console.log("使用默认分支成功")
                for (const item of contents) {
                  if (isRepoContentFile(item)) {
                    files.push({
                      fileName: item.name,
                      filePath: item.path,
                      fileSize: item.size || 0,
                      fileUrl: item.download_url || item.html_url || "",
                      fileKey: item.path,
                    })
                  } else if (isRepoContentDir(item)) {
                    await traverse(item.path)
                  }
                }
              }
            } catch (fallbackError) {
              console.error("使用默认分支也失败:", fallbackError)
            }
          }
        } else {
          console.warn("无法访问仓库根目录，可能是权限不足")
        }
      }
    }
  }

  await traverse()
  return files
}
