/**
 * Gitea 配置检查工具
 * 用于诊断 Gitea API 配置问题
 */
import { getGiteaEndpoint } from "@/src/lib/urls/urls"
import { getToken } from "@/src/services/auth"

export interface GiteaConfigStatus {
    giteaEndpoint: string | null
    token: string | null
    isValid: boolean
    errors: string[]
    warnings: string[]
}

/**
 * 检查 Gitea 配置状态
 */
export function checkGiteaConfig(): GiteaConfigStatus {
    const errors: string[] = []
    const warnings: string[] = []

    // 检查 Gitea API 地址
    const giteaEndpoint = getGiteaEndpoint()
    if (!giteaEndpoint) {
        errors.push("Gitea API 地址未配置")
    } else if (!giteaEndpoint.startsWith("http://") && !giteaEndpoint.startsWith("https://")) {
        errors.push("Gitea API 地址格式不正确，必须以 http:// 或 https:// 开头")
    } else if (giteaEndpoint.endsWith("/")) {
        warnings.push("Gitea API 地址不应以斜杠结尾")
    }

    // 检查 Token
    const token = getToken()
    if (!token) {
        errors.push("Gitea Access Token 未配置")
    } else if (token.length < 20) {
        warnings.push("Access Token 长度似乎不正确，请检查是否完整")
    }

    return {
        giteaEndpoint,
        token: token ? `${token.substring(0, 8)}...` : null, // 只显示前8位，保护隐私
        isValid: errors.length === 0,
        errors,
        warnings,
    }
}

/**
 * 获取配置说明
 */
export function getConfigInstructions(): string {
    return `
请按照以下步骤配置 Gitea：

1. 在项目根目录创建或编辑 .env.local 文件

2. 添加以下环境变量：

   NEXT_PUBLIC_GITEA_API_URL=https://your-gitea-server.com
   NEXT_PUBLIC_GIT_TOKEN=your-access-token

3. 重启开发服务器（npm run dev 或 yarn dev）

示例配置：
   NEXT_PUBLIC_GITEA_API_URL=https://gitea.example.com
   NEXT_PUBLIC_GIT_TOKEN=47bf13406b589a2a5265b42b95c894bb39081c2d

注意：
   - Gitea API 地址不应包含 /api/v1 路径
   - Access Token 可以在 Gitea 设置中生成
   - 确保环境变量以 NEXT_PUBLIC_ 开头（Next.js 客户端环境变量要求）
`
}
