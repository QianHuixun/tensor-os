import { proxyRequest, USE_PROXY, api } from "@/src/services/gitea/http"

/**
 * 获取仓库分支列表
 * GET /api/v1/repos/{owner}/{repo}/branches
 */
export async function getBranches(owner: string, repo: string): Promise<Array<{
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
}>> {
  if (USE_PROXY) {
    type BranchResponse = {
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
    }
    const data = await proxyRequest<BranchResponse[]>("GET", `/api/v1/repos/${owner}/${repo}/branches`)
    return data || []
  }

  const response = await api.get(`/api/v1/repos/${owner}/${repo}/branches`)
  return response.data
}

/**
 * 获取仓库提交历史
 * GET /api/v1/repos/{owner}/{repo}/commits?sha={branch}&page={page}&limit={limit}
 */
export async function getCommitHistory(
  owner: string,
  repo: string,
  branch: string = "main",
  page: number = 1,
  limit: number = 50
): Promise<Array<Record<string, unknown>>> {
  const path = `/api/v1/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&page=${page}&limit=${limit}`

  try {
    if (USE_PROXY) {
      const data = await proxyRequest<Array<Record<string, unknown>>>("GET", path)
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
}

/**
 * 获取仓库提交总数
 * 通过获取提交历史并计算总数
 */
export async function getCommitCount(owner: string, repo: string, branch: string = "main"): Promise<number> {
  try {
    let totalCount = 0
    let page = 1
    const pageSize = 100

    while (true) {
      const commits = await getCommitHistory(owner, repo, branch, page, pageSize)
      if (commits.length === 0) break

      totalCount += commits.length

      if (commits.length < pageSize) break

      page++

      if (page > 100) break
    }

    return totalCount
  } catch (error) {
    console.error("获取提交总数失败:", error)
    return 0
  }
}
