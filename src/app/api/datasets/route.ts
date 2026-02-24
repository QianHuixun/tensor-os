import { NextRequest, NextResponse } from "next/server"
import { asc } from "drizzle-orm"
import { db } from "@/src/db/db"
import { datasets } from "@/src/db/schema"
import type { Dataset } from "@/src/lib/types"

function toDataset(row: typeof datasets.$inferSelect): Dataset {
  return {
    id: row.id,
    name: row.name,
    dataFormat: row.dataFormat,
    latestVersion: row.latestVersion,
    dataVolume: row.dataVolume,
    updateTime: row.updateTime,
    createTime: row.createTime,
    creator: row.creator,
    description: row.description,
    files: (row.files as Dataset["files"]) ?? undefined,
    uploadType: (row.uploadType as Dataset["uploadType"]) ?? undefined,
    publicLink: row.publicLink ?? undefined,
    giteaRepo: (row.giteaRepo as Dataset["giteaRepo"]) ?? undefined,
  }
}

function toDatasetInsert(item: Dataset): typeof datasets.$inferInsert {
  return {
    id: item.id,
    name: item.name,
    dataFormat: item.dataFormat,
    latestVersion: item.latestVersion,
    dataVolume: item.dataVolume,
    updateTime: item.updateTime,
    createTime: item.createTime,
    creator: item.creator,
    description: item.description,
    files: item.files ?? null,
    uploadType: item.uploadType ?? null,
    publicLink: item.publicLink ?? null,
    giteaRepo: item.giteaRepo ?? null,
  }
}

export async function GET() {
  try {
    const rows = await db.select().from(datasets).orderBy(asc(datasets.createdAt))
    return NextResponse.json(rows.map(toDataset))
  } catch (error) {
    console.error("加载数据集元数据失败:", error)
    return NextResponse.json({ error: "加载数据集元数据失败" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const items = Array.isArray(body?.items) ? (body.items as Dataset[]) : null

    if (!items) {
      return NextResponse.json({ error: "items 必须是数组" }, { status: 400 })
    }

    await db.transaction(async (tx) => {
      await tx.delete(datasets)
      if (items.length > 0) {
        await tx.insert(datasets).values(items.map(toDatasetInsert))
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("保存数据集元数据失败:", error)
    return NextResponse.json({ error: "保存数据集元数据失败" }, { status: 500 })
  }
}
