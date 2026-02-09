import { NextRequest, NextResponse } from "next/server"
import { getGiteaEndpoint } from "@/src/lib/urls/urls"
import axios from "axios"

import type { ErrorResponseData } from "@/src/lib/types/api"

const normalizeErrorData = (data: unknown, fallbackMessage: string): ErrorResponseData => {
    if (typeof data === "string") {
        return { message: data }
    }
    if (data && typeof data === "object") {
        return data as ErrorResponseData
    }
    return { message: fallbackMessage }
}

const getAxiosErrorInfo = (error: unknown) => {
    if (axios.isAxiosError(error)) {
        const status = error.response?.status
        const statusText = error.response?.statusText
        const data = normalizeErrorData(error.response?.data, error.message || "未知错误")
        return { status, statusText, data }
    }
    return {
        status: undefined,
        statusText: undefined,
        data: normalizeErrorData(undefined, error instanceof Error ? error.message : "未知错误"),
    }
}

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
            try {
                const response = await axios.get(apiPath, {
                    responseType: 'blob',
                })
                return new NextResponse(response.data, {
                    headers: {
                        "Content-Type": response.headers['content-type'] || "application/octet-stream",
                    },
                })
            } catch (error: unknown) {
                const { status, statusText, data } = getAxiosErrorInfo(error)
                return NextResponse.json(
                    { error: `下载失败: ${data.message || statusText || "未知错误"}` },
                    { status: status || 500 }
                )
            }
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
        try {
            const response = await axios.post(fullUrl, body, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `token ${token}`,
                },
            })

            return NextResponse.json(response.data, {
                status: response.status,
                headers: {
                    "Content-Type": "application/json",
                },
            })
        } catch (error: unknown) {
            const { status, statusText, data } = getAxiosErrorInfo(error)
            
            console.error("Gitea API 请求失败:", {
                status,
                statusText,
                url: fullUrl,
                error: data
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: data.message || data.error || statusText,
                    status: status || 500,
                    details: data
                },
                { status: status || 500 }
            )
        }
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

        try {
            const response = await axios.get(fullUrl, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `token ${token}`,
                },
            })

            return NextResponse.json(response.data, {
                status: response.status,
                headers: {
                    "Content-Type": "application/json",
                },
            })
        } catch (error: unknown) {
            const { status, statusText, data } = getAxiosErrorInfo(error)
            
            console.error("Gitea API 请求失败:", {
                status,
                statusText,
                url: fullUrl,
                error: data
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: data.message || data.error || statusText,
                    status: status || 500,
                    details: data
                },
                { status: status || 500 }
            )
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

        try {
            const response = await axios.put(fullUrl, body, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `token ${token}`,
                },
            })

            return NextResponse.json(response.data, {
                status: response.status,
                headers: {
                    "Content-Type": "application/json",
                },
            })
        } catch (error: unknown) {
            const { status, statusText, data } = getAxiosErrorInfo(error)
            
            console.error("Gitea API 请求失败:", {
                status,
                statusText,
                url: fullUrl,
                error: data
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: data.message || data.error || statusText,
                    status: status || 500,
                    details: data
                },
                { status: status || 500 }
            )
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

        try {
            const response = await axios.delete(fullUrl, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `token ${token}`,
                },
            })

            // DELETE 请求可能返回 204 No Content
            if (response.status === 204) {
                return new NextResponse(null, { status: 204 })
            }

            // 如果有响应数据，返回 JSON
            if (response.data) {
                return NextResponse.json(response.data, {
                    status: response.status,
                    headers: {
                        "Content-Type": "application/json",
                    },
                })
            }

            // 如果没有响应数据，返回空响应
            return new NextResponse(null, { status: response.status })
        } catch (error: unknown) {
            // DELETE 请求可能返回 204 No Content，这是成功的
            if (axios.isAxiosError(error) && error.response?.status === 204) {
                return new NextResponse(null, { status: 204 })
            }

            const { status, statusText, data } = getAxiosErrorInfo(error)
            
            console.error("Gitea API 请求失败:", {
                status,
                statusText,
                url: fullUrl,
                error: data
            })
            
            return NextResponse.json(
                {
                    error: "Gitea API 请求失败",
                    message: data.message || data.error || statusText,
                    status: status || 500,
                    details: data
                },
                { status: status || 500 }
            )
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
