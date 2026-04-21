import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/src/lib/auth"
import {
  createFineTuningTask,
  listFineTuningTasks,
} from "@/src/services/finetuning.server"
import type { CreateFineTuningTaskPayload } from "@/src/lib/types/finetuning"

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    const tasks = await listFineTuningTasks()
    return NextResponse.json(tasks)
  } catch (error) {
    console.error("加载调优任务失败:", error)
    return NextResponse.json({ error: "加载调优任务失败" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "未授权" }, { status: 401 })
    }

    const payload = (await request.json()) as CreateFineTuningTaskPayload
    const result = await createFineTuningTask(payload, session.user)

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json(result.task, { status: 201 })
  } catch (error) {
    console.error("创建调优任务失败:", error)
    return NextResponse.json({ error: "创建调优任务失败" }, { status: 500 })
  }
}
