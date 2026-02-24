import { NextRequest, NextResponse } from "next/server"
import { asc } from "drizzle-orm"
import { db } from "@/src/db/db"
import { datasetVersions } from "@/src/db/schema"
import type { DatasetVersion } from "@/src/lib/types"

function toDatasetVersion(row: typeof datasetVersions.$inferSelect): DatasetVersion {
  return {
    datasetId: row.datasetId,
    version: row.version,
    description: row.description,
    files: (row.files as DatasetVersion["files"]) ?? undefined,
    uploadType: row.uploadType as DatasetVersion["uploadType"],
    publicLink: row.publicLink ?? undefined,
    commitHash: row.commitHash ?? undefined,
    createTime: row.createTime,
    updateTime: row.updateTime ?? undefined,
    giteaRepo: (row.giteaRepo as DatasetVersion["giteaRepo"]) ?? undefined,
  }
}

function toDatasetVersionInsert(item: DatasetVersion): typeof datasetVersions.$inferInsert {
  return {
    id: `${item.datasetId}:${item.version}`,
    datasetId: item.datasetId,
    version: item.version,
    description: item.description,
    files: item.files ?? null,
    uploadType: item.uploadType,
    publicLink: item.publicLink ?? null,
    commitHash: item.commitHash ?? null,
    createTime: item.createTime,
    updateTime: item.updateTime ?? null,
    giteaRepo: item.giteaRepo ?? null,
  }
}

export async function GET() {
  try {
    const rows = await db.select().from(datasetVersions).orderBy(asc(datasetVersions.createdAt))
    return NextResponse.json(rows.map(toDatasetVersion))
  } catch (error) {
    console.error("加载数据集版本元数据失败:", error)
    return NextResponse.json({ error: "加载数据集版本元数据失败" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const items = Array.isArray(body?.items) ? (body.items as DatasetVersion[]) : null

    if (!items) {
      return NextResponse.json({ error: "items 必须是数组" }, { status: 400 })
    }

    await db.transaction(async (tx) => {
      await tx.delete(datasetVersions)
      if (items.length > 0) {
        await tx.insert(datasetVersions).values(items.map(toDatasetVersionInsert))
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("保存数据集版本元数据失败:", error)
    return NextResponse.json({ error: "保存数据集版本元数据失败" }, { status: 500 })
  }
}
