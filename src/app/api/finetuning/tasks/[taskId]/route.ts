import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/src/lib/auth"
import {
  deleteFineTuningTask,
  getFineTuningTaskById,
} from "@/src/services/finetuning.server"

type RouteContext = {
  params: Promise<{ taskId: string }>
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    const { taskId } = await context.params
    const task = await getFineTuningTaskById(taskId)
    if (!task) {
      return NextResponse.json({ error: "任务不存在" }, { status: 404 })
    }

    return NextResponse.json(task)
  } catch (error) {
    console.error("加载调优任务详情失败:", error)
    return NextResponse.json({ error: "加载调优任务详情失败" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    const { taskId } = await context.params
    const result = await deleteFineTuningTask(taskId, session.user.id)
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("删除调优任务失败:", error)
    return NextResponse.json({ error: "删除调优任务失败" }, { status: 500 })
  }
}
