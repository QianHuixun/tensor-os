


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
 * Gitea 仓库内容文件类型
 */
export interface RepoContentFile {
  type: "file"
  name: string
  path: string
  size?: number
  html_url?: string
  download_url?: string
}

/**
 * Gitea 仓库内容目录类型
 */
export interface RepoContentDir {
  type: "dir"
  name: string
  path: string
}

/**
 * Gitea 配置状态
 */
export interface GiteaConfigStatus {
  giteaEndpoint: string | null
  token: string | null
  isValid: boolean
  errors: string[]
  warnings: string[]
}

/**
 * Gitea Hook 返回值类型
 */
export interface UseGiteaRepositoryReturn {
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