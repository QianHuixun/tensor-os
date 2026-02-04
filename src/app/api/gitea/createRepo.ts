import { api } from "@/src/lib/request/axios"

export interface CreateRepoParams {
    name: string
    description?: string
    private?: boolean
    auto_init?: boolean
}

export const createRepo = (data: CreateRepoParams) => {
    return api.post("/user/repos", data)
}