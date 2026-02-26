import type { Repository, CreateRepositoryParams } from "@/src/lib/types/gitea"
import { proxyRequest, USE_PROXY, requireGiteaEndpoint, requireToken, api } from "@/src/services/gitea/http"
import { downloadFileFromUrl, isGitRepositoryUrl, uploadFileWithLFS } from "@/src/services/gitea/files"

/**
 * 创建用户仓库
 * POST /api/v1/user/repos
 * 参考: https://docs.gitea.com/api/1.25/#operation/createUserRepo
 */
export async function createRepository(params: CreateRepositoryParams): Promise<Repository> {
  if (USE_PROXY) {
    const data = await proxyRequest<Repository>("POST", "/api/v1/user/repos", {
      name: params.name,
      description: params.description || "",
      private: params.private ?? false,
      auto_init: params.auto_init ?? false,
      gitignores: params.gitignores,
      license: params.license,
      default_branch: params.default_branch || "main",
      has_issues: params.has_issues ?? true,
      has_wiki: params.has_wiki ?? true,
      has_pull_requests: params.has_pull_requests ?? true,
      has_projects: params.has_projects ?? true,
      has_releases: params.has_releases ?? true,
    })
    if (!data) {
        throw new Error("Failed to create repository")
    }
    return data
  }

  requireGiteaEndpoint()
  requireToken()

  const response = await api.post<Repository>("/api/v1/user/repos", {
    name: params.name,
    description: params.description || "",
    private: params.private ?? false,
    auto_init: params.auto_init ?? false,
    gitignores: params.gitignores,
    license: params.license,
    default_branch: params.default_branch || "main",
    has_issues: params.has_issues ?? true,
    has_wiki: params.has_wiki ?? true,
    has_pull_requests: params.has_pull_requests ?? true,
    has_projects: params.has_projects ?? true,
    has_releases: params.has_releases ?? true,
  })
  return response.data
}

/**
 * 获取用户的所有仓库列表
 * GET /api/v1/user/repos
 */
export async function getUserRepositories(): Promise<Repository[]> {
  const response = await api.get<Repository[]>("/api/v1/user/repos")
  return response.data
}

/**
 * 获取指定仓库信息
 * GET /api/v1/repos/{owner}/{repo}
 */
export async function getRepository(owner: string, repo: string): Promise<Repository> {
  const response = await api.get<Repository>(`/api/v1/repos/${owner}/${repo}`)
  return response.data
}

/**
 * 删除仓库
 * DELETE /api/v1/repos/{owner}/{repo}
 */
export async function deleteRepository(owner: string, repo: string): Promise<void> {
  if (USE_PROXY) {
    await proxyRequest("DELETE", `/api/v1/repos/${owner}/${repo}`)
    return
  }

  await api.delete(`/api/v1/repos/${owner}/${repo}`)
}

/**
 * 迁移远程 Git 仓库到 Gitea
 * POST /api/v1/repos/migrate
 * 参考: https://docs.gitea.com/api/1.25/#operation/repoMigrate
 */
export async function migrateRepository(params: {
  /** 源 Git 仓库地址（必填） */
  clone_addr: string
  /** 目标仓库名称（必填） */
  repo_name: string
  /** 仓库描述 */
  description?: string
  /** 是否为私有仓库，默认为 false */
  private?: boolean
  /** 是否启用镜像，默认为 false */
  mirror?: boolean
  /** 是否启用 LFS，默认为 true */
  lfs?: boolean
  /** 是否启用 Wiki，默认为 true */
  wiki?: boolean
  /** 是否启用 Issues，默认为 true */
  issues?: boolean
  /** 是否启用 Pull Requests，默认为 true */
  pulls?: boolean
  /** 是否启用 Releases，默认为 true */
  releases?: boolean
  /** 是否启用 Milestones，默认为 true */
  milestones?: boolean
  /** 是否启用 Labels，默认为 true */
  labels?: boolean
  /** 是否启用 Comments，默认为 true */
  comments?: boolean
  /** 认证用户名（如果源仓库需要认证） */
  auth_username?: string
  /** 认证密码或 Token（如果源仓库需要认证） */
  auth_password?: string
  /** 认证 Token（如果源仓库需要认证） */
  auth_token?: string
  /** 服务类型（git, github, gitea, gitlab, gogs, one_dev, gitbucket, codeberg） */
  service?: string
  /** 仓库所有者（用户名或组织名） */
  uid?: number
}): Promise<Repository> {
  requireGiteaEndpoint()
  requireToken()

  if (USE_PROXY) {
    const data = await proxyRequest<Repository>("POST", "/api/v1/repos/migrate", {
      clone_addr: params.clone_addr,
      repo_name: params.repo_name,
      description: params.description || "",
      private: params.private ?? false,
      mirror: params.mirror ?? false,
      lfs: params.lfs ?? true,
      wiki: params.wiki ?? true,
      issues: params.issues ?? true,
      pulls: params.pulls ?? true,
      releases: params.releases ?? true,
      milestones: params.milestones ?? true,
      labels: params.labels ?? true,
      comments: params.comments ?? true,
      auth_username: params.auth_username,
      auth_password: params.auth_password,
      auth_token: params.auth_token,
      service: params.service,
      uid: params.uid,
    })
    if (!data) {
        throw new Error("Failed to migrate repository")
    }
    return data
  }

  const response = await api.post<Repository>("/api/v1/repos/migrate", {
    clone_addr: params.clone_addr,
    repo_name: params.repo_name,
    description: params.description || "",
    private: params.private ?? false,
    mirror: params.mirror ?? false,
    lfs: params.lfs ?? true,
    wiki: params.wiki ?? true,
    issues: params.issues ?? true,
    pulls: params.pulls ?? true,
    releases: params.releases ?? true,
    milestones: params.milestones ?? true,
    labels: params.labels ?? true,
    comments: params.comments ?? true,
    auth_username: params.auth_username,
    auth_password: params.auth_password,
    auth_token: params.auth_token,
    service: params.service,
    uid: params.uid,
  })
  return response.data
}

/**
 * 创建仓库并上传文件（从公共链接）
 * 这是一个便捷方法，整合了创建仓库、下载文件和上传文件的流程
 */
export async function createRepositoryWithFiles(
  repoName: string,
  description: string,
  publicLinks: string[],
  options?: {
    private?: boolean
    branch?: string
  },
  onProgress?: (current: number, total: number) => void
): Promise<{
  repository: Repository
  uploadedFiles: Array<{
    path: string
    url: string
    size: number
  }>
}> {
  requireGiteaEndpoint()
  requireToken()

  const gitRepoLinks = publicLinks.filter((link) => isGitRepositoryUrl(link))
  const fileLinks = publicLinks.filter((link) => !isGitRepositoryUrl(link))

  if (gitRepoLinks.length > 0 && fileLinks.length === 0) {
    const gitRepoUrl = gitRepoLinks[0]

    const repository = await migrateRepository({
      clone_addr: gitRepoUrl,
      repo_name: repoName,
      description: description,
      private: options?.private ?? true,
      mirror: false,
      lfs: true,
      wiki: true,
      issues: true,
      pulls: true,
      releases: true,
      milestones: true,
      labels: true,
      comments: true,
    })

    return {
      repository,
      uploadedFiles: [],
    }
  }

  const repository = await createRepository({
    name: repoName,
    description,
    private: true,
    auto_init: true,
    default_branch: options?.branch || "main",
  })

  const owner = repository.owner.username
  const repo = repository.name
  const branch = options?.branch || "main"

  const uploadedFiles = [] as Array<{ path: string; url: string; size: number }>
  const totalFiles = fileLinks.length

  for (let i = 0; i < fileLinks.length; i++) {
    const link = fileLinks[i]
    try {
      const fileBlob = await downloadFileFromUrl(link)

      let fileName: string
      try {
        const urlObj = new URL(link)
        fileName = urlObj.pathname.split("/").pop() || `file-${i + 1}`
        fileName = fileName.split("?")[0]
      } catch {
        fileName = `file-${i + 1}`
      }

      const filepath = fileName

      const result = await uploadFileWithLFS(
        owner,
        repo,
        filepath,
        fileBlob,
        `Add file from public link: ${fileName}`,
        branch
      )

      uploadedFiles.push({
        path: filepath,
        url: result.content.html_url,
        size: result.content.size,
      })

      if (onProgress) {
        onProgress(i + 1, totalFiles)
      }
    } catch (error) {
      console.error(`上传文件失败 ${link}:`, error)
      throw new Error(
        `上传文件失败: ${link}\n错误: ${
          error instanceof Error ? error.message : "未知错误"
        }`
      )
    }
  }

  return {
    repository,
    uploadedFiles,
  }
}
