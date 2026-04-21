import type { Repository, CreateRepositoryParams } from "@/src/lib/types/gitea"
import {
  createRepository,
  createRepositoryWithFiles,
  deleteRepository,
  getRepository,
  getUserRepositories,
  migrateRepository,
} from "@/src/services/gitea/repositories"
import {
  createOrUpdateFile,
  downloadFileFromUrl,
  getFileContent,
  getRepositoryContents,
  getRepositoryFiles,
  isGitRepositoryUrl,
  uploadFileWithLFS,
} from "@/src/services/gitea/files"
import { getBranches, getCommitCount, getCommitHistory } from "@/src/services/gitea/commits"

export type { Repository, CreateRepositoryParams }

/**
 * Gitea API 服务
 */
export const giteaService = {
  createRepository,
  getUserRepositories,
  getRepository,
  deleteRepository,
  migrateRepository,
  createOrUpdateFile,
  uploadFileWithLFS,
  isGitRepositoryUrl,
  downloadFileFromUrl,
  createRepositoryWithFiles,
  getRepositoryContents,
  getFileContent,
  getRepositoryFiles,
  getBranches,
  getCommitCount,
  getCommitHistory,
}
