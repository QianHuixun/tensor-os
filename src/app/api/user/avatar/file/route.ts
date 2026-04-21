import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/src/lib/auth"
import { StorageError } from "@/src/lib/types/storage"
import { buildAvatarFolder, createAvatarStorageProvider } from "@/src/services/avatar/avatar-storage"

const IMAGE_CONTENT_TYPES: Record<string, string> = {
  avif: "image/avif",
  gif: "image/gif",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
}

function inferContentTypeByKey(key: string): string {
  const extension = key.split(".").pop()?.toLowerCase() ?? ""
  return IMAGE_CONTENT_TYPES[extension] ?? "application/octet-stream"
}

function createUnauthorizedResponse() {
  return NextResponse.json({ error: "未授权" }, { status: 401 })
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    const userId = session?.user?.id
    if (!userId) {
      return createUnauthorizedResponse()
    }

    const key = request.nextUrl.searchParams.get("key")
    if (!key) {
      return NextResponse.json({ error: "缺少头像对象 key" }, { status: 400 })
    }

    const allowedPrefix = `${buildAvatarFolder(userId)}/`
    if (!key.startsWith(allowedPrefix)) {
      return NextResponse.json({ error: "无权访问该头像" }, { status: 403 })
    }

    const provider = createAvatarStorageProvider()
    const imageBuffer = await provider.getFileArrayBufferByKey(key)
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": inferContentTypeByKey(key),
        "Cache-Control": "private, max-age=60",
      },
    })
  } catch (error) {
    console.error("读取头像文件失败:", error)
    if (error instanceof StorageError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    return NextResponse.json({ error: "读取头像文件失败" }, { status: 500 })
  }
}
