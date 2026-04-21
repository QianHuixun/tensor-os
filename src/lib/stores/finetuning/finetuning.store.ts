import { create } from "zustand"
import type { FineTuningStore } from "@/src/lib/types/stores"
import {
  cancelFineTuningTask,
  createFineTuningTask,
  deleteFineTuningTask,
  getFineTuningLogs,
  getFineTuningTask,
  getFineTuningTasks,
  retryFineTuningTask,
} from "@/src/services/finetuning"

function upsertTaskInList(tasks: FineTuningStore["tasks"], task: FineTuningStore["tasks"][number]) {
  const index = tasks.findIndex((item) => item.id === task.id)
  if (index === -1) {
    return [task, ...tasks]
  }

  const nextTasks = [...tasks]
  nextTasks[index] = task
  return nextTasks
}

export const useFineTuningStore = create<FineTuningStore>((set) => ({
  tasks: [],
  selectedTask: null,
  logs: [],
  isLoading: false,
  isSubmitting: false,
  error: null,

  fetchTasks: async () => {
    set({ isLoading: true, error: null })
    try {
      const tasks = await getFineTuningTasks()
      set({ tasks, isLoading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "加载调优任务失败",
        isLoading: false,
      })
    }
  },

  createTask: async (payload) => {
    set({ isSubmitting: true, error: null })
    try {
      const task = await createFineTuningTask(payload)
      set((state) => ({
        tasks: upsertTaskInList(state.tasks, task),
        selectedTask: task,
        isSubmitting: false,
      }))
      return task
    } catch (error) {
      const message = error instanceof Error ? error.message : "创建调优任务失败"
      set({ error: message, isSubmitting: false })
      throw error
    }
  },

  fetchTask: async (taskId) => {
    set({ isLoading: true, error: null })
    try {
      const task = await getFineTuningTask(taskId)
      set((state) => ({
        selectedTask: task,
        tasks: upsertTaskInList(state.tasks, task),
        isLoading: false,
      }))
      return task
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "加载调优任务详情失败",
        isLoading: false,
      })
      return null
    }
  },

  fetchLogs: async (taskId) => {
    set({ error: null })
    try {
      const logs = await getFineTuningLogs(taskId)
      set({ logs })
    } catch (error) {
      const message = error instanceof Error ? error.message : "加载调优日志失败"
      set({ error: message })
      throw error
    }
  },

  cancelTask: async (taskId) => {
    set({ error: null })
    try {
      const task = await cancelFineTuningTask(taskId)
      set((state) => ({
        tasks: upsertTaskInList(state.tasks, task),
        selectedTask: state.selectedTask?.id === task.id ? task : state.selectedTask,
      }))
    } catch (error) {
      const message = error instanceof Error ? error.message : "取消调优任务失败"
      set({ error: message })
      throw error
    }
  },

  retryTask: async (taskId) => {
    set({ error: null })
    try {
      const task = await retryFineTuningTask(taskId)
      set((state) => ({
        tasks: upsertTaskInList(state.tasks, task),
        selectedTask: state.selectedTask?.id === task.id ? task : state.selectedTask,
      }))
    } catch (error) {
      const message = error instanceof Error ? error.message : "重试调优任务失败"
      set({ error: message })
      throw error
    }
  },

  deleteTask: async (taskId) => {
    set({ error: null })
    try {
      await deleteFineTuningTask(taskId)
      set((state) => ({
        tasks: state.tasks.filter((item) => item.id !== taskId),
        selectedTask: state.selectedTask?.id === taskId ? null : state.selectedTask,
        logs: state.selectedTask?.id === taskId ? [] : state.logs,
      }))
    } catch (error) {
      const message = error instanceof Error ? error.message : "删除调优任务失败"
      set({ error: message })
      throw error
    }
  },

  reset: () => {
    set({
      tasks: [],
      selectedTask: null,
      logs: [],
      isLoading: false,
      isSubmitting: false,
      error: null,
    })
  },
}))
