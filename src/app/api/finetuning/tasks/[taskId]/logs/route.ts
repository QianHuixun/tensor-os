import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/src/lib/auth"
import { getFineTuningTaskById, listFineTuningLogs } from "@/src/services/finetuning.server"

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

    const logs = await listFineTuningLogs(taskId)
    return NextResponse.json(logs)
  } catch (error) {
    console.error("加载调优任务日志失败:", error)
    return NextResponse.json({ error: "加载调优任务日志失败" }, { status: 500 })
  }
}
