import { useState, useCallback } from "react"
import { giteaService, CreateRepositoryParams, Repository } from "@/src/services/gitea"

interface UseGiteaRepositoryReturn {
    /** 创建仓库 */
    createRepository: (params: CreateRepositoryParams) => Promise<Repository>
    /** 获取用户仓库列表 */
    getUserRepositories: () => Promise<Repository[]>
    /** 获取指定仓库信息 */
    getRepository: (owner: string, repo: string) => Promise<Repository>
    /** 删除仓库 */
    deleteRepository: (owner: string, repo: string) => Promise<void>
    /** 加载状态 */
    loading: boolean
    /** 错误信息 */
    error: Error | null
}

/**
 * Gitea 仓库管理 Hook
 * 
 * 使用前请确保：
 * 1. 设置环境变量 NEXT_PUBLIC_GITEA_API_URL（Gitea 服务器地址）
 * 2. 设置环境变量 NEXT_PUBLIC_GIT_TOKEN（access token）或使用 setToken() 设置
 * 
 * @example
 * ```tsx
 * const { createRepository, loading, error } = useGiteaRepository()
 * 
 * const handleCreate = async () => {
 *   try {
 *     const repo = await createRepository({
 *       name: "my-repo",
 *       description: "My repository",
 *       private: false
 *     })
 *     console.log("创建成功:", repo)
 *   } catch (err) {
 *     console.error("创建失败:", err)
 *   }
 * }
 * ```
 */
export function useGiteaRepository(): UseGiteaRepositoryReturn {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<Error | null>(null)

    const createRepository = useCallback(async (params: CreateRepositoryParams): Promise<Repository> => {
        setLoading(true)
        setError(null)
        try {
            const repository = await giteaService.createRepository(params)
            return repository
        } catch (err) {
            const error = err instanceof Error ? err : new Error("创建仓库失败")
            setError(error)
            throw error
        } finally {
            setLoading(false)
        }
    }, [])

    const getUserRepositories = useCallback(async (): Promise<Repository[]> => {
        setLoading(true)
        setError(null)
        try {
            const repositories = await giteaService.getUserRepositories()
            return repositories
        } catch (err) {
            const error = err instanceof Error ? err : new Error("获取仓库列表失败")
            setError(error)
            throw error
        } finally {
            setLoading(false)
        }
    }, [])

    const getRepository = useCallback(async (owner: string, repo: string): Promise<Repository> => {
        setLoading(true)
        setError(null)
        try {
            const repository = await giteaService.getRepository(owner, repo)
            return repository
        } catch (err) {
            const error = err instanceof Error ? err : new Error("获取仓库信息失败")
            setError(error)
            throw error
        } finally {
            setLoading(false)
        }
    }, [])

    const deleteRepository = useCallback(async (owner: string, repo: string): Promise<void> => {
        setLoading(true)
        setError(null)
        try {
            await giteaService.deleteRepository(owner, repo)
        } catch (err) {
            const error = err instanceof Error ? err : new Error("删除仓库失败")
            setError(error)
            throw error
        } finally {
            setLoading(false)
        }
    }, [])

    return {
        createRepository,
        getUserRepositories,
        getRepository,
        deleteRepository,
        loading,
        error,
    }
}
