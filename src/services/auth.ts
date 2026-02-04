const GITEA_TOKEN_KEY = "gitea_access_token"

/**
 * 获取 Gitea access token
 * 优先从环境变量获取，如果没有则从 localStorage 获取
 */
export const getToken = (): string | null => {
    // 优先使用环境变量中的 token
    if (typeof window !== "undefined") {
        const envToken = process.env.NEXT_PUBLIC_GITEA_TOKEN
        if (envToken) {
            return envToken
        }
        
        // 从 localStorage 获取
        const storedToken = localStorage.getItem(GITEA_TOKEN_KEY)
        if (storedToken) {
            return storedToken
        }
    }
    
    return null
}

/**
 * 设置 Gitea access token 到 localStorage
 */
export const setToken = (token: string): void => {
    if (typeof window !== "undefined") {
        localStorage.setItem(GITEA_TOKEN_KEY, token)
    }
}

/**
 * 清除 Gitea access token
 */
export const clearToken = (): void => {
    if (typeof window !== "undefined") {
        localStorage.removeItem(GITEA_TOKEN_KEY)
    }
}