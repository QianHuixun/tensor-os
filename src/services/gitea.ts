import { api } from "../lib/request/axios"
import { getGiteaEndpoint } from "@/src/lib/urls/urls"
import { getToken } from "./auth"

/**
 * 是否使用代理模式（通过 Next.js API 路由）
 * 用于解决 CORS 跨域问题
 */
const USE_PROXY = typeof window !== "undefined" // 客户端使用代理，服务端直接调用

/**
 * 通过代理调用 Gitea API
 */
async function proxyRequest(method: string, path: string, data?: any): Promise<any> {
    const url = `/api/gitea/proxy?path=${encodeURIComponent(path)}`
    const response = await fetch(url, {
        method,
        headers: {
            "Content-Type": "application/json",
        },
        body: data ? JSON.stringify(data) : undefined,
    })

    if (!response.ok) {
        // DELETE 请求可能返回 204 No Content，这是成功的
        if (method === "DELETE" && response.status === 204) {
            return
        }
        
        let error: any
        try {
            error = await response.json()
        } catch {
            error = { message: response.statusText }
        }
        throw new Error(error.message || error.error || `请求失败: ${response.statusText}`)
    }

    // DELETE 请求可能返回 204 No Content，没有响应体
    if (response.status === 204) {
        return
    }

    // 尝试解析 JSON 响应
    try {
        return await response.json()
    } catch {
        // 如果没有 JSON 响应，返回空对象
        return {}
    }
}

/**
 * Gitea 创建仓库的请求参数
 * 参考: https://docs.gitea.com/api/1.25/#tag/repository/operation/createUserRepo
 */
export interface CreateRepositoryParams {
    /** 仓库名称（必填） */
    name: string
    /** 仓库描述 */
    description?: string
    /** 是否为私有仓库，默认为 false */
    private?: boolean
    /** 是否自动初始化仓库（创建 README），默认为 false */
    auto_init?: boolean
    /** Git 忽略文件模板 */
    gitignores?: string
    /** 许可证模板 */
    license?: string
    /** 默认分支名称，默认为 "main" */
    default_branch?: string
    /** 是否包含问题跟踪，默认为 true */
    has_issues?: boolean
    /** 是否包含 Wiki，默认为 true */
    has_wiki?: boolean
    /** 是否包含拉取请求，默认为 true */
    has_pull_requests?: boolean
    /** 是否包含项目，默认为 true */
    has_projects?: boolean
    /** 是否包含发布，默认为 true */
    has_releases?: boolean
}

/**
 * Gitea 仓库信息响应
 */
export interface Repository {
    id: number
    owner: {
        id: number
        login: string
        full_name: string
        email: string
        avatar_url: string
        language: string
        is_admin: boolean
        last_login: string
        created: string
        username: string
    }
    name: string
    full_name: string
    description: string
    empty: boolean
    private: boolean
    fork: boolean
    template: boolean
    parent?: Repository
    mirror: boolean
    size: number
    html_url: string
    ssh_url: string
    clone_url: string
    original_url: string
    website: string
    stars_count: number
    forks_count: number
    watchers_count: number
    open_issues_count: number
    topics: string[]
    archived: boolean
    disabled: boolean
    created_at: string
    updated_at: string
    permissions: {
        admin: boolean
        push: boolean
        pull: boolean
    }
    has_issues: boolean
    has_wiki: boolean
    has_pull_requests: boolean
    has_projects: boolean
    has_releases: boolean
    default_branch: string
}

/**
 * Gitea API 服务
 */
export const giteaService = {
    /**
     * 创建用户仓库
     * POST /api/v1/user/repos
     * 参考: https://docs.gitea.com/api/1.25/#operation/createUserRepo
     */
    createRepository: async (params: CreateRepositoryParams): Promise<Repository> => {
        // 客户端使用代理，服务端直接调用
        if (USE_PROXY) {
            return proxyRequest("POST", "/api/v1/user/repos", {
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
        }

        // 服务端直接调用（SSR 场景）
        // 检查 Gitea API 地址是否配置
        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            throw new Error(
                "Gitea API 地址未配置。请在环境变量中设置 NEXT_PUBLIC_GITEA_API_URL（例如：https://gitea.example.com）"
            )
        }

        // 检查 Token 是否配置
        const token = getToken()
        if (!token) {
            throw new Error(
                "Gitea Access Token 未配置。请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN 或使用 setToken() 设置"
            )
        }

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
    },

    /**
     * 获取用户的所有仓库列表
     * GET /api/v1/user/repos
     */
    getUserRepositories: async (): Promise<Repository[]> => {
        const response = await api.get<Repository[]>("/api/v1/user/repos")
        return response.data
    },

    /**
     * 获取指定仓库信息
     * GET /api/v1/repos/{owner}/{repo}
     */
    getRepository: async (owner: string, repo: string): Promise<Repository> => {
        const response = await api.get<Repository>(`/api/v1/repos/${owner}/${repo}`)
        return response.data
    },

    /**
     * 删除仓库
     * DELETE /api/v1/repos/{owner}/{repo}
     */
    deleteRepository: async (owner: string, repo: string): Promise<void> => {
        // 客户端使用代理，服务端直接调用
        if (USE_PROXY) {
            await proxyRequest("DELETE", `/api/v1/repos/${owner}/${repo}`)
            return
        }

        // 服务端直接调用
        await api.delete(`/api/v1/repos/${owner}/${repo}`)
    },

    /**
     * 迁移远程 Git 仓库到 Gitea
     * POST /api/v1/repos/migrate
     * 参考: https://docs.gitea.com/api/1.25/#operation/repoMigrate
     */
    migrateRepository: async (params: {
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
    }): Promise<Repository> => {
        // 检查配置
        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            throw new Error(
                "Gitea API 地址未配置。请在环境变量中设置 NEXT_PUBLIC_GITEA_API_URL"
            )
        }

        const token = getToken()
        if (!token) {
            throw new Error(
                "Gitea Access Token 未配置。请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN"
            )
        }

        // 客户端使用代理，服务端直接调用
        if (USE_PROXY) {
            return proxyRequest("POST", "/api/v1/repos/migrate", {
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
        }

        // 服务端直接调用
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
    },

    /**
     * 创建或更新文件
     * PUT /api/v1/repos/{owner}/{repo}/contents/{filepath}
     * 参考: https://docs.gitea.com/api/1.25/#operation/repoCreateFile
     */
    createOrUpdateFile: async (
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
    }> => {
        // 客户端使用代理，服务端直接调用
        if (USE_PROXY) {
            return proxyRequest("PUT", `/api/v1/repos/${owner}/${repo}/contents/${filepath}`, {
                message,
                content: btoa(unescape(encodeURIComponent(content))), // Base64 编码
                branch: branch || "main",
            })
        }

        const response = await api.put(
            `/api/v1/repos/${owner}/${repo}/contents/${filepath}`,
            {
                message,
                content: btoa(unescape(encodeURIComponent(content))), // Base64 编码
                branch: branch || "main",
            }
        )
        return response.data
    },

    /**
     * 使用 Git LFS 上传大文件
     * 参考: https://docs.gitea.com/api/1.25/#tag/repository/operation/repoCreateFile
     * 
     * 注意：Gitea 会自动处理大文件，如果文件超过配置的 LFS 阈值，会自动使用 Git LFS
     * 对于大文件，Gitea API 会自动处理 LFS 上传
     */
    uploadFileWithLFS: async (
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
    }> => {
        // 将文件转换为 Base64
        const base64Content = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => {
                try {
                    const result = reader.result as string
                    // 移除 data URL 前缀 (data:...;base64,)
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

        // 客户端使用代理，服务端直接调用
        if (USE_PROXY) {
            return proxyRequest("PUT", `/api/v1/repos/${owner}/${repo}/contents/${filepath}`, {
                message,
                content: base64Content,
                branch: branch || "main",
            })
        }

        const response = await api.put(
            `/api/v1/repos/${owner}/${repo}/contents/${filepath}`,
            {
                message,
                content: base64Content,
                branch: branch || "main",
            }
        )
        return response.data
    },

    /**
     * 检查 URL 是否是 Git 仓库链接
     */
    isGitRepositoryUrl: (url: string): boolean => {
        return url.endsWith('.git') || url.includes('/.git')
    },

    /**
     * 从公共链接下载文件
     * 注意：Git 仓库链接不能直接下载，需要使用 Git 客户端
     */
    downloadFileFromUrl: async (url: string): Promise<Blob> => {
        // 检查是否是 Git 仓库链接
        if (giteaService.isGitRepositoryUrl(url)) {
            throw new Error(
                `这是一个 Git 仓库链接，不能直接下载文件。\n` +
                `Git 仓库链接: ${url}\n\n` +
                `请使用以下方式之一：\n` +
                `1. 提供具体的文件下载链接（不是 .git 链接）\n` +
                `2. 或者我们可以在 Gitea 中创建仓库并保存 Git 仓库链接作为源链接`
            )
        }

        // 使用代理下载文件（解决 CORS 问题）
        if (typeof window !== "undefined") {
            // 客户端：通过 Next.js API 代理下载
            try {
                const response = await fetch(`/api/gitea/proxy?path=${encodeURIComponent(url)}&download=true`)
                if (!response.ok) {
                    throw new Error(`下载文件失败: ${response.statusText}`)
                }
                return response.blob()
            } catch (error) {
                // 如果代理失败，尝试直接下载（可能会遇到 CORS）
                console.warn("代理下载失败，尝试直接下载:", error)
            }
        }

        // 直接下载（服务端或代理失败时）
        const response = await fetch(url)
        if (!response.ok) {
            throw new Error(`下载文件失败: ${response.statusText}`)
        }
        return response.blob()
    },

    /**
     * 创建仓库并上传文件（从公共链接）
     * 这是一个便捷方法，整合了创建仓库、下载文件和上传文件的流程
     * 
     * @param repoName 仓库名称
     * @param description 仓库描述
     * @param publicLinks 公共链接数组
     * @param options 可选配置
     * @param onProgress 进度回调函数 (current, total)
     */
    createRepositoryWithFiles: async (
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
    }> => {
        // 验证配置
        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            throw new Error(
                "Gitea API 地址未配置。\n\n请在 .env.local 文件中添加：\nNEXT_PUBLIC_GITEA_API_URL=https://your-gitea-server.com"
            )
        }

        const token = getToken()
        if (!token) {
            throw new Error(
                "Gitea Access Token 未配置。\n\n请在 .env.local 文件中添加：\nNEXT_PUBLIC_GIT_TOKEN=your-access-token"
            )
        }

        // 检查是否有 Git 仓库链接
        const gitRepoLinks = publicLinks.filter(link => giteaService.isGitRepositoryUrl(link))
        const fileLinks = publicLinks.filter(link => !giteaService.isGitRepositoryUrl(link))

        if (gitRepoLinks.length > 0 && fileLinks.length === 0) {
            // 如果只有 Git 仓库链接，使用迁移 API 将仓库迁移到 Gitea
            // 只迁移第一个 Git 仓库（如果有多个，可以后续扩展）
            const gitRepoUrl = gitRepoLinks[0]

            console.log("开始迁移 Git 仓库:", gitRepoUrl)

            // 使用迁移 API 迁移仓库
            const repository = await giteaService.migrateRepository({
                clone_addr: gitRepoUrl,
                repo_name: repoName,
                description: description,
                private: options?.private ?? true,
                mirror: false, // 不启用镜像，直接迁移
                lfs: true, // 启用 LFS 支持
                wiki: true,
                issues: true,
                pulls: true,
                releases: true,
                milestones: true,
                labels: true,
                comments: true,
            })

            console.log("Git 仓库迁移成功:", repository)

            return {
                repository,
                uploadedFiles: [], // 迁移的仓库包含所有文件，不需要单独上传
            }
        }

        // 1. 创建仓库
        const repository = await giteaService.createRepository({
            name: repoName,
            description,
            private: true,
            auto_init: true,
            default_branch: options?.branch || "main",
        })

        const owner = repository.owner.username
        const repo = repository.name
        const branch = options?.branch || "main"

        // 2. 下载并上传文件（只处理文件链接，跳过 Git 仓库链接）
        const uploadedFiles = []
        const totalFiles = fileLinks.length

        for (let i = 0; i < fileLinks.length; i++) {
            const link = fileLinks[i]
            try {
                // 从公共链接下载文件
                const fileBlob = await giteaService.downloadFileFromUrl(link)

                // 从 URL 中提取文件名
                let fileName: string
                try {
                    const urlObj = new URL(link)
                    fileName = urlObj.pathname.split("/").pop() || `file-${i + 1}`
                    // 清理文件名，移除查询参数
                    fileName = fileName.split("?")[0]
                } catch {
                    // 如果 URL 解析失败，使用默认文件名
                    fileName = `file-${i + 1}`
                }

                const filepath = fileName

                // 上传文件到仓库（Gitea 会自动处理 LFS）
                const result = await giteaService.uploadFileWithLFS(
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

                // 更新进度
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
    },

    /**
     * 获取仓库文件/目录内容
     * GET /api/v1/repos/{owner}/{repo}/contents/{filepath}
     * 参考: https://docs.gitea.com/api/1.25/#operation/repoGetContents
     */
    getRepositoryContents: async (
        owner: string,
        repo: string,
        filepath: string = "",
        ref?: string
    ): Promise<any> => {
        // 构建路径参数
        const path = filepath ? `/${encodeURIComponent(filepath)}` : ""
        const refParam = ref ? `?ref=${encodeURIComponent(ref)}` : ""
        const fullPath = `/api/v1/repos/${owner}/${repo}/contents${path}${refParam}`
        
        if (USE_PROXY) {
            return proxyRequest("GET", fullPath)
        }

        const response = await api.get(fullPath)
        return response.data
    },

    /**
     * 获取仓库文件内容（文本文件）
     * GET /api/v1/repos/{owner}/{repo}/contents/{filepath}
     * 返回解码后的文件内容
     */
    getFileContent: async (
        owner: string,
        repo: string,
        filepath: string,
        ref?: string
    ): Promise<string> => {
        const contents = await giteaService.getRepositoryContents(owner, repo, filepath, ref)
        
        // 如果是数组（目录），抛出错误
        if (Array.isArray(contents)) {
            throw new Error(`路径 ${filepath} 是一个目录，不是文件`)
        }

        // 如果是文件，解码 Base64 内容
        if (contents.type === "file" && contents.content) {
            try {
                // Gitea API 返回的 content 是 Base64 编码的
                const decoded = atob(contents.content)
                return decoded
            } catch (error) {
                throw new Error(`解码文件内容失败: ${error instanceof Error ? error.message : "未知错误"}`)
            }
        }

        throw new Error(`无法获取文件内容: ${filepath}`)
    },

    /**
     * 递归获取仓库所有文件
     * 返回文件列表，格式与 FileItem 兼容
     */
    getRepositoryFiles: async (
        owner: string,
        repo: string,
        ref?: string
    ): Promise<Array<{
        fileName: string
        filePath: string
        fileSize: number
        fileUrl: string
        fileKey: string
    }>> => {
        const files: Array<{
            fileName: string
            filePath: string
            fileSize: number
            fileUrl: string
            fileKey: string
        }> = []

        const traverse = async (path: string = "") => {
            try {
                const contents = await giteaService.getRepositoryContents(owner, repo, path, ref)
                
                // 如果是文件
                if (!Array.isArray(contents)) {
                    if (contents.type === "file") {
                        files.push({
                            fileName: contents.name,
                            filePath: contents.path,
                            fileSize: contents.size || 0,
                            fileUrl: contents.html_url || contents.download_url || "",
                            fileKey: contents.path, // 使用路径作为 key
                        })
                    }
                    return
                }

                // 如果是目录，递归遍历
                if (Array.isArray(contents)) {
                    if (contents.length === 0 && path === "") {
                        // 根目录为空，仓库可能是空的
                        console.warn("仓库根目录为空，可能是新创建的仓库")
                        return
                    }
                    
                    for (const item of contents) {
                        if (item.type === "file") {
                            files.push({
                                fileName: item.name,
                                filePath: item.path,
                                fileSize: item.size || 0,
                                fileUrl: item.html_url || item.download_url || "",
                                fileKey: item.path,
                            })
                        } else if (item.type === "dir") {
                            await traverse(item.path)
                        }
                    }
                }
            } catch (error) {
                console.error(`遍历路径失败 ${path}:`, error)
                // 如果是根路径失败，可能是仓库为空、分支不存在或权限问题
                if (path === "") {
                    const errorMsg = error instanceof Error ? error.message : String(error)
                    if (errorMsg.includes("404") || errorMsg.includes("not found")) {
                        console.warn(`无法访问仓库根目录 (分支: ${ref || "未指定"})，可能是分支不存在或仓库为空`)
                        // 如果是 404 错误且是根路径，尝试不指定分支（使用默认分支）
                        if (ref) {
                            console.log("尝试不使用分支参数访问...")
                            try {
                                const contents = await giteaService.getRepositoryContents(owner, repo, "")
                                if (Array.isArray(contents) && contents.length > 0) {
                                    console.log("使用默认分支成功")
                                    for (const item of contents) {
                                        if (item.type === "file") {
                                            files.push({
                                                fileName: item.name,
                                                filePath: item.path,
                                                fileSize: item.size || 0,
                                                fileUrl: item.html_url || item.download_url || "",
                                                fileKey: item.path,
                                            })
                                        } else if (item.type === "dir") {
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
    },

    /**
     * 获取仓库分支列表
     * GET /api/v1/repos/{owner}/{repo}/branches
     */
    getBranches: async (owner: string, repo: string): Promise<Array<{
        name: string
        commit: {
            id: string
            message: string
            url: string
            author: {
                name: string
                email: string
                username: string
            }
            timestamp: string
        }
        protected: boolean
    }>> => {
        if (USE_PROXY) {
            return proxyRequest("GET", `/api/v1/repos/${owner}/${repo}/branches`)
        }

        const response = await api.get(`/api/v1/repos/${owner}/${repo}/branches`)
        return response.data
    },

    /**
     * 获取仓库提交总数
     * 通过获取提交历史并计算总数
     * 注意：Gitea API 不直接返回总数，需要遍历所有提交
     */
    getCommitCount: async (owner: string, repo: string, branch: string = "main"): Promise<number> => {
        try {
            // 获取提交历史，通过分页获取所有提交来计算总数
            let totalCount = 0
            let page = 1
            const pageSize = 100
            
            while (true) {
                const commits = await giteaService.getCommitHistory(owner, repo, branch, page, pageSize)
                if (commits.length === 0) break
                
                totalCount += commits.length
                
                // 如果返回的提交数少于页面大小，说明已经是最后一页
                if (commits.length < pageSize) break
                
                page++
                
                // 限制最大页数，避免无限循环
                if (page > 100) break
            }
            
            return totalCount
        } catch (error) {
            console.error("获取提交总数失败:", error)
            return 0
        }
    },

    /**
     * 获取仓库提交历史
     * GET /api/v1/repos/{owner}/{repo}/commits?sha={branch}&page={page}&limit={limit}
     */
    getCommitHistory: async (
        owner: string,
        repo: string,
        branch: string = "main",
        page: number = 1,
        limit: number = 50
    ): Promise<Array<any>> => {
        const path = `/api/v1/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&page=${page}&limit=${limit}`
        
        try {
            if (USE_PROXY) {
                const data = await proxyRequest("GET", path)
                console.log("通过代理获取提交记录:", { path, data })
                return Array.isArray(data) ? data : []
            }

            const response = await api.get(path)
            console.log("直接获取提交记录:", { path, data: response.data })
            return Array.isArray(response.data) ? response.data : []
        } catch (error) {
            console.error("获取提交历史失败:", error)
            if (error instanceof Error) {
                console.error("错误详情:", error.message)
            }
            throw error
        }
    },
}
