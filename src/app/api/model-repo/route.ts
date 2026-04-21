import { NextRequest, NextResponse } from "next/server"
import { asc } from "drizzle-orm"
import { db } from "@/src/db/db"
import { modelRepo } from "@/src/db/schema"
import type { Model } from "@/src/lib/types"

function getModelRepoErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  if (
    message.includes("fine_tuning_task_id") ||
    message.includes("metadata") ||
    message.includes("column")
  ) {
    return "模型仓库数据表结构过旧，请先执行最新数据库迁移后重试"
  }

  return null
}

function toModel(row: typeof modelRepo.$inferSelect): Model {
  return {
    id: row.id,
    name: row.name,
    fileName: row.fileName,
    fileSize: row.fileSize,
    fileUrl: row.fileUrl ?? undefined,
    fileKey: row.fileKey ?? undefined,
    status: row.status,
    baseModel: row.baseModel,
    source: row.source,
    uploadType: row.uploadType,
    uploadMode: (row.uploadMode as Model["uploadMode"]) ?? undefined,
    files: (row.files as Model["files"]) ?? undefined,
    createdAt: row.createdAt.toISOString(),
    giteaRepo: (row.giteaRepo as Model["giteaRepo"]) ?? undefined,
    fineTuningTaskId: row.fineTuningTaskId ?? undefined,
    metadata: (row.metadata as Model["metadata"]) ?? undefined,
  }
}

function toModelInsert(item: Model): typeof modelRepo.$inferInsert {
  const createdAt = new Date(item.createdAt)

  return {
    id: item.id,
    name: item.name,
    fileName: item.fileName,
    fileSize: item.fileSize,
    fileUrl: item.fileUrl ?? null,
    fileKey: item.fileKey ?? null,
    status: item.status,
    baseModel: item.baseModel,
    source: item.source,
    uploadType: item.uploadType,
    uploadMode: item.uploadMode ?? null,
    files: item.files ?? null,
    createdAt: Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
    giteaRepo: item.giteaRepo ?? null,
    fineTuningTaskId: item.fineTuningTaskId ?? null,
    metadata: item.metadata ?? null,
  }
}

export async function GET() {
  try {
    const rows = await db.select().from(modelRepo).orderBy(asc(modelRepo.createdAt))
    return NextResponse.json(rows.map(toModel))
  } catch (error) {
    console.error("加载模型仓库元数据失败:", error)
    const friendlyMessage = getModelRepoErrorMessage(error)
    return NextResponse.json(
      { error: friendlyMessage ?? "加载模型仓库元数据失败" },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const items = Array.isArray(body?.items) ? (body.items as Model[]) : null

    if (!items) {
      return NextResponse.json({ error: "items 必须是数组" }, { status: 400 })
    }

    await db.transaction(async (tx) => {
      await tx.delete(modelRepo)
      if (items.length > 0) {
        await tx.insert(modelRepo).values(items.map(toModelInsert))
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("保存模型仓库元数据失败:", error)
    const friendlyMessage = getModelRepoErrorMessage(error)
    return NextResponse.json(
      { error: friendlyMessage ?? "保存模型仓库元数据失败" },
      { status: 500 }
    )
  }
}
