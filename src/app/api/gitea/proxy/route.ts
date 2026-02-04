import { NextRequest, NextResponse } from "next/server"
import { getGiteaEndpoint } from "@/src/lib/urls/urls"

/**
 * 在服务端获取 Token（从环境变量）
 */
function getServerToken(): string | null {
    return process.env.NEXT_PUBLIC_GIT_TOKEN || process.env.NEXT_PUBLIC_GITEA_TOKEN || null
}
/**
 * Gitea API 代理路由
 * 用于解决 CORS 跨域问题
 * 
 * 使用方法：
 * POST /api/gitea/proxy?path=/api/v1/user/repos
 * Body: { ...请求体 }
 */
export async function POST(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const apiPath = searchParams.get("path")
        const isDownload = searchParams.get("download") === "true"

        // 如果是下载请求，直接转发到目标 URL
        if (isDownload && apiPath) {
            const response = await fetch(apiPath)
            if (!response.ok) {
                return NextResponse.json(
                    { error: `下载失败: ${response.statusText}` },
                    { status: response.status }
                )
            }
            const blob = await response.blob()
            return new NextResponse(blob, {
                headers: {
                    "Content-Type": blob.type || "application/octet-stream",
                },
            })
        }

        if (!apiPath) {
            return NextResponse.json(
                { error: "缺少 path 参数" },
                { status: 400 }
            )
        }

        // 获取 Gitea API 地址
        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            return NextResponse.json(
                { error: "Gitea API 地址未配置" },
                { status: 500 }
            )
        }

        // 获取 Token（服务端从环境变量读取）
        const token = getServerToken()
        if (!token) {
            console.error("Gitea Access Token 未配置，请检查环境变量 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN")
            return NextResponse.json(
                { 
                    error: "Gitea Access Token 未配置",
                    message: "请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN"
                },
                { status: 500 }
            )
        }

        // 构建完整的 API URL
        const fullUrl = `${giteaEndpoint}${apiPath}`

        // 获取请求体
        const body = await request.json()

        // 转发请求到 Gitea API
        const response = await fetch(fullUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `token ${token}`,
            },
            body: JSON.stringify(body),
        })

        // 检查响应状态
        if (!response.ok) {
            let errorData: any
            try {
                errorData = await response.json()
            } catch {
                errorData = { message: response.statusText }
            }
            
            console.error("Gitea API 请求失败:", {
                status: response.status,
                statusText: response.statusText,
                url: fullUrl,
                error: errorData
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: errorData.message || errorData.error || response.statusText,
                    status: response.status,
                    details: errorData
                },
                { status: response.status }
            )
        }

        // 获取响应数据
        const data = await response.json()

        // 返回响应
        return NextResponse.json(data, {
            status: response.status,
            headers: {
                "Content-Type": "application/json",
            },
        })
    } catch (error) {
        console.error("Gitea API 代理错误:", error)
        return NextResponse.json(
            {
                error: "代理请求失败",
                message: error instanceof Error ? error.message : "未知错误",
                stack: error instanceof Error ? error.stack : undefined
            },
            { status: 500 }
        )
    }
}

/**
 * GET 请求代理
 */
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const apiPath = searchParams.get("path")

        if (!apiPath) {
            return NextResponse.json(
                { error: "缺少 path 参数" },
                { status: 400 }
            )
        }

        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            return NextResponse.json(
                { error: "Gitea API 地址未配置" },
                { status: 500 }
            )
        }

        const token = getServerToken()
        if (!token) {
            console.error("Gitea Access Token 未配置，请检查环境变量 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN")
            return NextResponse.json(
                { 
                    error: "Gitea Access Token 未配置",
                    message: "请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN"
                },
                { status: 500 }
            )
        }

        const fullUrl = `${giteaEndpoint}${apiPath}`

        const response = await fetch(fullUrl, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `token ${token}`,
            },
        })

        // 检查响应状态
        if (!response.ok) {
            let errorData: any
            try {
                errorData = await response.json()
            } catch {
                errorData = { message: response.statusText }
            }
            
            console.error("Gitea API 请求失败:", {
                status: response.status,
                statusText: response.statusText,
                url: fullUrl,
                error: errorData
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: errorData.message || errorData.error || response.statusText,
                    status: response.status,
                    details: errorData
                },
                { status: response.status }
            )
        }

        const data = await response.json()

        return NextResponse.json(data, {
            status: response.status,
            headers: {
                "Content-Type": "application/json",
            },
        })
    } catch (error) {
        console.error("Gitea API 代理错误:", error)
        return NextResponse.json(
            {
                error: "代理请求失败",
                message: error instanceof Error ? error.message : "未知错误",
            },
            { status: 500 }
        )
    }
}

/**
 * PUT 请求代理（用于上传文件）
 */
export async function PUT(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const apiPath = searchParams.get("path")

        if (!apiPath) {
            return NextResponse.json(
                { error: "缺少 path 参数" },
                { status: 400 }
            )
        }

        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            return NextResponse.json(
                { error: "Gitea API 地址未配置" },
                { status: 500 }
            )
        }

        const token = getServerToken()
        if (!token) {
            console.error("Gitea Access Token 未配置，请检查环境变量 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN")
            return NextResponse.json(
                { 
                    error: "Gitea Access Token 未配置",
                    message: "请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN"
                },
                { status: 500 }
            )
        }

        const fullUrl = `${giteaEndpoint}${apiPath}`
        const body = await request.json()

        const response = await fetch(fullUrl, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `token ${token}`,
            },
            body: JSON.stringify(body),
        })

        // 检查响应状态
        if (!response.ok) {
            let errorData: any
            try {
                errorData = await response.json()
            } catch {
                errorData = { message: response.statusText }
            }
            
            console.error("Gitea API 请求失败:", {
                status: response.status,
                statusText: response.statusText,
                url: fullUrl,
                error: errorData
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: errorData.message || errorData.error || response.statusText,
                    status: response.status,
                    details: errorData
                },
                { status: response.status }
            )
        }

        const data = await response.json()

        return NextResponse.json(data, {
            status: response.status,
            headers: {
                "Content-Type": "application/json",
            },
        })
    } catch (error) {
        console.error("Gitea API 代理错误:", error)
        return NextResponse.json(
            {
                error: "代理请求失败",
                message: error instanceof Error ? error.message : "未知错误",
            },
            { status: 500 }
        )
    }
}

/**
 * DELETE 请求代理（用于删除仓库等）
 */
export async function DELETE(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const apiPath = searchParams.get("path")

        if (!apiPath) {
            return NextResponse.json(
                { error: "缺少 path 参数" },
                { status: 400 }
            )
        }

        const giteaEndpoint = getGiteaEndpoint()
        if (!giteaEndpoint) {
            return NextResponse.json(
                { error: "Gitea API 地址未配置" },
                { status: 500 }
            )
        }

        const token = getServerToken()
        if (!token) {
            console.error("Gitea Access Token 未配置，请检查环境变量 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN")
            return NextResponse.json(
                { 
                    error: "Gitea Access Token 未配置",
                    message: "请在环境变量中设置 NEXT_PUBLIC_GIT_TOKEN 或 NEXT_PUBLIC_GITEA_TOKEN"
                },
                { status: 500 }
            )
        }

        const fullUrl = `${giteaEndpoint}${apiPath}`

        const response = await fetch(fullUrl, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
                Authorization: `token ${token}`,
            },
        })

        // DELETE 请求可能返回 204 No Content
        if (response.status === 204) {
            return new NextResponse(null, { status: 204 })
        }

        // 检查响应状态
        if (!response.ok) {
            let errorData: any
            try {
                errorData = await response.json()
            } catch {
                errorData = { message: response.statusText }
            }
            
            console.error("Gitea API 请求失败:", {
                status: response.status,
                statusText: response.statusText,
                url: fullUrl,
                error: errorData
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: errorData.message || errorData.error || response.statusText,
                    status: response.status,
                    details: errorData
                },
                { status: response.status }
            )
        }

        // 尝试解析响应（如果有内容）
        try {
            const data = await response.json()
            return NextResponse.json(data, {
                status: response.status,
                headers: {
                    "Content-Type": "application/json",
                },
            })
        } catch {
            // 如果没有 JSON 响应，返回空响应
            return new NextResponse(null, { status: response.status })
        }
    } catch (error) {
        console.error("Gitea API 代理错误:", error)
        return NextResponse.json(
            {
                error: "代理请求失败",
                message: error instanceof Error ? error.message : "未知错误",
            },
            { status: 500 }
        )
    }
}
