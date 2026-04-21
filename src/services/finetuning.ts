import { apiClient } from "@/src/lib/request/api"
import type { CreateFineTuningTaskPayload, FineTuningLog, FineTuningTask } from "@/src/lib/types/finetuning"

const FINETUNING_TASKS_ENDPOINT = "/api/finetuning/tasks"

export async function getFineTuningTasks(): Promise<FineTuningTask[]> {
  const response = await apiClient.get<FineTuningTask[]>(FINETUNING_TASKS_ENDPOINT)
  return response.data || []
}

export async function createFineTuningTask(payload: CreateFineTuningTaskPayload): Promise<FineTuningTask> {
  const response = await apiClient.post<FineTuningTask>(FINETUNING_TASKS_ENDPOINT, payload)
  return response.data
}

export async function getFineTuningTask(taskId: string): Promise<FineTuningTask> {
  const response = await apiClient.get<FineTuningTask>(`${FINETUNING_TASKS_ENDPOINT}/${taskId}`)
  return response.data
}

export async function cancelFineTuningTask(taskId: string): Promise<FineTuningTask> {
  const response = await apiClient.post<FineTuningTask>(`${FINETUNING_TASKS_ENDPOINT}/${taskId}/cancel`)
  return response.data
}

export async function retryFineTuningTask(taskId: string): Promise<FineTuningTask> {
  const response = await apiClient.post<FineTuningTask>(`${FINETUNING_TASKS_ENDPOINT}/${taskId}/retry`)
  return response.data
}

export async function deleteFineTuningTask(taskId: string): Promise<void> {
  await apiClient.delete(`${FINETUNING_TASKS_ENDPOINT}/${taskId}`)
}

export async function getFineTuningLogs(taskId: string): Promise<FineTuningLog[]> {
  const response = await apiClient.get<FineTuningLog[]>(`${FINETUNING_TASKS_ENDPOINT}/${taskId}/logs`)
  return response.data || []
}
