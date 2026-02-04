/**
 * Gitea API 使用示例
 * 
 * 使用前请确保：
 * 1. 设置环境变量 NEXT_PUBLIC_GITEA_API_URL（Gitea 服务器地址，如：https://gitea.example.com）
 * 2. 设置环境变量 NEXT_PUBLIC_GIT_TOKEN（access token）或使用 setToken() 设置
 */

import { giteaService } from "./gitea"
import { setToken } from "./auth"

// 示例：初始化 token（如果使用代码设置而不是环境变量）
export const initGiteaToken = () => {
    // 方式1: 使用环境变量（推荐）
    // 在 .env.local 中设置: NEXT_PUBLIC_GIT_TOKEN=47bf13406b589a2a5265b42b95c894bb39081c2d
    // 方式2: 使用代码设置（不推荐，仅用于测试）
    // setToken("47bf13406b589a2a5265b42b95c894bb39081c2d")
}

// 示例：创建仓库
export const createRepositoryExample = async () => {
    try {
        const repository = await giteaService.createRepository({
            name: "my-new-repo",
            description: "这是一个新创建的仓库",
            private: false,
            auto_init: true, // 自动初始化，创建 README
            default_branch: "main",
        })
        
        console.log("仓库创建成功:", repository)
        console.log("仓库 URL:", repository.html_url)
        console.log("克隆地址:", repository.clone_url)
        
        return repository
    } catch (error) {
        console.error("创建仓库失败:", error)
        throw error
    }
}

// 示例：获取用户的所有仓库
export const getUserRepositoriesExample = async () => {
    try {
        const repos = await giteaService.getUserRepositories()
        console.log("用户仓库列表:", repos)
        return repos
    } catch (error) {
        console.error("获取仓库列表失败:", error)
        throw error
    }
}

// 示例：获取指定仓库信息
export const getRepositoryExample = async (owner: string, repo: string) => {
    try {
        const repository = await giteaService.getRepository(owner, repo)
        console.log("仓库信息:", repository)
        return repository
    } catch (error) {
        console.error("获取仓库信息失败:", error)
        throw error
    }
}
