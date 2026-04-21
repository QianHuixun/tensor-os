import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/src/lib/auth"
import { cancelFineTuningTask } from "@/src/services/finetuning.server"

type RouteContext = {
  params: Promise<{ taskId: string }>
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    const { taskId } = await context.params
    const result = await cancelFineTuningTask(taskId, session.user.id)
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json(result.task)
  } catch (error) {
    console.error("取消调优任务失败:", error)
    return NextResponse.json({ error: "取消调优任务失败" }, { status: 500 })
  }
}
