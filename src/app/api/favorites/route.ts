import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/src/lib/auth"
import { db } from "@/src/db/db"
import { favorites } from "@/src/db/schema"
import { eq, and } from "drizzle-orm"
import { randomUUID } from "crypto"

// GET - 获取当前用户的所有收藏
export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    const userFavorites = await db
      .select()
      .from(favorites)
      .where(eq(favorites.userId, session.user.id))
      .orderBy(favorites.createdAt)

    return NextResponse.json(userFavorites)
  } catch (error) {
    console.error("获取收藏失败:", error)
    return NextResponse.json(
      { error: "获取收藏失败" },
      { status: 500 }
    )
  }
}

// POST - 添加收藏
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { title, url, icon, category } = body

    if (!title || !url || !category) {
      return NextResponse.json(
        { error: "缺少必需字段" },
        { status: 400 }
      )
    }

    // 检查是否已存在
    const existing = await db
      .select()
      .from(favorites)
      .where(
        and(
          eq(favorites.userId, session.user.id),
          eq(favorites.url, url)
        )
      )
      .limit(1)

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "已收藏" },
        { status: 409 }
      )
    }

    // 创建新收藏
    const newFavorite = {
      id: randomUUID(),
      userId: session.user.id,
      title,
      url,
      icon: icon || null,
      category,
    }

    await db.insert(favorites).values(newFavorite)

    return NextResponse.json(newFavorite, { status: 201 })
  } catch (error) {
    console.error("添加收藏失败:", error)
    return NextResponse.json(
      { error: "添加收藏失败" },
      { status: 500 }
    )
  }
}

// DELETE - 删除收藏
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const url = searchParams.get("url")

    if (!url) {
      return NextResponse.json(
        { error: "缺少 url 参数" },
        { status: 400 }
      )
    }

    await db
      .delete(favorites)
      .where(
        and(
          eq(favorites.userId, session.user.id),
          eq(favorites.url, url)
        )
      )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("删除收藏失败:", error)
    return NextResponse.json(
      { error: "删除收藏失败" },
      { status: 500 }
    )
  }
}
