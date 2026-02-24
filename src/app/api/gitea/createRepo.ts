import { api } from "@/src/lib/request/axios"
import type { CreateRepositoryParams } from "@/src/lib/types/gitea"

export const createRepo = (data: CreateRepositoryParams) => {
    return api.post("/user/repos", data)
}
