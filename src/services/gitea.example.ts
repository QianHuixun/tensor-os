import { giteaService } from "./gitea"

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
