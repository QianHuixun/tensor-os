/**
 * 模型精调相关类型定义
 */
export interface FineTuningTask {
  id: string
  name: string
  status: "运行中" | "已完成" | "失败" | "待运行"
  description?: string
  modelProduct?: string
  baseModel?: string
  trainingMethod?: string
  tags?: string[]
  createTime?: string
  runtime?: string
  creator?: string
  model?: string
  dataset?: string
  createdAt?: string
  updatedAt?: string
}
