import { NextRequest, NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { auth } from "@/src/lib/auth"
import { db } from "@/src/db/db"
import { user } from "@/src/db/schema"
import type { AvatarResponse } from "@/src/lib/types/avatar"
import { StorageError, UploadError } from "@/src/lib/types/storage"
import {
  AVATAR_FILE_SIZE_LIMIT_BYTES,
  AVATAR_FILE_TYPE_PREFIX,
  buildAvatarFileProxyUrl,
  buildAvatarFolder,
  createAvatarStorageProvider,
  resolveAvatarKey,
} from "@/src/services/avatar/avatar-storage"

async function getAuthedUserId(request: NextRequest): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers })
  return session?.user?.id ?? null
}

async function getCurrentAvatar(userId: string): Promise<string | null> {
  const [currentUser] = await db
    .select({ image: user.image })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)

  return currentUser?.image ?? null
}

async function persistAvatar(userId: string, image: string | null): Promise<void> {
  await db
    .update(user)
    .set({
      image,
      updatedAt: new Date(),
    })
    .where(eq(user.id, userId))
}

function createUnauthorizedResponse() {
  return NextResponse.json({ error: "未授权" }, { status: 401 })
}

function createAvatarResponse(image: string | null, repaired: boolean = false) {
  const payload: AvatarResponse = { image, repaired }
  return NextResponse.json(payload)
}

function validateAvatarFile(file: File): string | null {
  if (file.size === 0) {
    return "请选择头像文件"
  }

  if (!file.type.startsWith(AVATAR_FILE_TYPE_PREFIX)) {
    return "头像文件必须为图片类型"
  }

  if (file.size > AVATAR_FILE_SIZE_LIMIT_BYTES) {
    return "头像文件不能超过 5MB"
  }

  return null
}

async function cleanupAvatarObject(image: string | null) {
  if (!image) {
    return
  }

  try {
    const provider = createAvatarStorageProvider()
    const key = resolveAvatarKey(image, provider)
    if (!key) {
      return
    }
    await provider.deleteFile(key)
  } catch (error) {
    console.warn("删除旧头像文件失败，忽略并继续:", error)
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthedUserId(request)
    if (!userId) {
      return createUnauthorizedResponse()
    }

    const currentImage = await getCurrentAvatar(userId)
    if (!currentImage) {
      return createAvatarResponse(null)
    }

    const provider = createAvatarStorageProvider()
    const key = resolveAvatarKey(currentImage, provider)
    if (!key) {
      return createAvatarResponse(currentImage)
    }

    const exists = await provider.fileExists(key)
    if (exists) {
      return createAvatarResponse(buildAvatarFileProxyUrl(key))
    }

    await persistAvatar(userId, null)
    return createAvatarResponse(null, true)
  } catch (error) {
    console.error("获取头像失败:", error)
    return NextResponse.json({ error: "获取头像失败" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userId = await getAuthedUserId(request)
    if (!userId) {
      return createUnauthorizedResponse()
    }

    const formData = await request.formData()
    const file = formData.get("file")

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "缺少头像文件" }, { status: 400 })
    }

    const validationError = validateAvatarFile(file)
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    const oldImage = await getCurrentAvatar(userId)
    const provider = createAvatarStorageProvider()
    const uploadResult = await provider.uploadFile({
      file,
      filename: file.name || `${userId}.png`,
      contentType: file.type || "application/octet-stream",
      folder: buildAvatarFolder(userId),
    })

    await persistAvatar(userId, uploadResult.url)
    await cleanupAvatarObject(oldImage)

    return createAvatarResponse(buildAvatarFileProxyUrl(uploadResult.key))
  } catch (error) {
    console.error("上传头像失败:", error)
    if (error instanceof UploadError || error instanceof StorageError) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ error: "上传头像失败" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await getAuthedUserId(request)
    if (!userId) {
      return createUnauthorizedResponse()
    }

    const currentImage = await getCurrentAvatar(userId)
    await cleanupAvatarObject(currentImage)
    await persistAvatar(userId, null)

    return createAvatarResponse(null)
  } catch (error) {
    console.error("删除头像失败:", error)
    return NextResponse.json({ error: "删除头像失败" }, { status: 500 })
  }
}
