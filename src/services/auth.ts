let memoryToken: string | null = null

/**
 * 获取 Gitea access token
 * 优先从环境变量获取，其次使用运行时内存中的 token
 */
export const getToken = (): string | null => {
    const envToken = process.env.NEXT_PUBLIC_GITEA_TOKEN
    if (envToken) {
        return envToken
    }

    return memoryToken
}

/**
 * 设置 Gitea access token 到内存
 */
export const setToken = (token: string): void => {
    memoryToken = token
}

/**
 * 清除 Gitea access token
 */
export const clearToken = (): void => {
    memoryToken = null
}
