import { NextRequest, NextResponse } from "next/server"
import axios from "axios"

function getServerToken(): string | null {
  return process.env.NEXT_PUBLIC_GIT_TOKEN || process.env.NEXT_PUBLIC_GITEA_TOKEN || null
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const fileUrl = searchParams.get("url")
  const fileName = searchParams.get("name") ?? "download"

  if (!fileUrl) {
    return NextResponse.json({ error: "缺少 url 参数" }, { status: 400 })
  }

  const token = getServerToken()
  const headers: Record<string, string> = {}
  if (token) {
    headers["Authorization"] = `token ${token}`
  }

  try {
    const response = await axios.get<ArrayBuffer>(fileUrl, {
      responseType: "arraybuffer",
      headers,
    })

    const contentType =
      (response.headers["content-type"] as string) || "application/octet-stream"

    return new NextResponse(response.data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      },
    })
  } catch (error) {
    const message = axios.isAxiosError(error)
      ? (error.response?.statusText ?? error.message)
      : "未知错误"
    return NextResponse.json({ error: `下载失败: ${message}` }, { status: 500 })
  }
}
