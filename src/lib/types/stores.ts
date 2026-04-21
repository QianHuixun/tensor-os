import type { Model, Dataset, DatasetVersion, FileNode, FileItem } from "@/src/lib/types"
import type {
  DataUsage,
  DataFormat,
  TextGenerationType,
  VisualUnderstandingType,
  VectorizationType,
} from "@/src/lib/types/dataset"
import type { CreateFineTuningTaskPayload, FineTuningLog, FineTuningTask } from "@/src/lib/types/finetuning"

/**
 * Model Card Commit
 */
export interface ModelCardCommit {
  id: string
  message: string
  author: { name: string; username: string; date: string }
  timestamp: string
}

/**
 * Model Card Store
 */
export interface ModelCardStore {
  // State
  activeTab: "introduction" | "files"
  model: Model | null
  fileTree: FileNode[]
  expandedFolders: Set<string>
  fileList: FileItem[]
  selectedFile: FileItem | null
  isDetailDialogOpen: boolean
  fileContent: string | null
  isLoadingContent: boolean
  contentError: string | null
  readmeContent: string | null
  isLoadingReadme: boolean
  branches: Array<{ name: string }>
  selectedBranch: string
  isBranchDropdownOpen: boolean
  commitCount: number
  isLoadingCommits: boolean
  commits: ModelCardCommit[]
  isCommitsDialogOpen: boolean

  // Simple setters
  setActiveTab: (tab: "introduction" | "files") => void
  setSelectedFile: (file: FileItem | null) => void
  setIsDetailDialogOpen: (open: boolean) => void
  setIsBranchDropdownOpen: (open: boolean) => void
  setIsCommitsDialogOpen: (open: boolean) => void

  // Actions
  loadModelData: (modelId: string) => Promise<void>
  buildFileTree: (modelData: Model) => void
  getFileList: (modelData: Model) => FileItem[]
  loadReadmeContent: (fileKey: string, modelData: Model) => Promise<void>
  loadFilesFromGitea: (owner: string, repo: string, branch?: string) => Promise<void>
  toggleFolder: (path: string) => void
  loadFileContent: (fileKey: string) => Promise<void>
  handleOpenDetail: (file: FileItem) => void
  loadCommits: () => Promise<void>
  handleBranchChange: (branch: string) => Promise<void>
  handleOpenCommitsDialog: () => Promise<void>

  reset: () => void
}

/**
 * Dataset Details Store
 */
export interface DatasetDetailsStore {
  // State
  dataset: Dataset | null
  versions: DatasetVersion[]
  selectedVersion: DatasetVersion | null
  activeTab: "preview" | "details"
  selectedFile: FileItem | null
  fileContent: string
  isLoadingContent: boolean
  contentError: string
  deleteDialogOpen: boolean
  versionToDelete: DatasetVersion | null
  isDeleting: boolean

  // Simple setters
  setSelectedVersion: (version: DatasetVersion | null) => void
  setActiveTab: (tab: "preview" | "details") => void
  setSelectedFile: (file: FileItem | null) => void
  setFileContent: (content: string) => void
  setDeleteDialogOpen: (open: boolean) => void

  // Actions
  loadFilesFromGitea: (owner: string, repo: string, commitHash?: string, branch?: string) => Promise<FileItem[]>
  loadDatasetAndVersions: (datasetId: string) => Promise<{ notFound: boolean }>
  loadFileContent: (file: FileItem) => Promise<void>
  handleFileSelect: (file: FileItem) => void
  handleDeleteVersionClick: (version: DatasetVersion) => void
  handleDeleteVersion: (datasetId: string, onAllDeleted: () => void) => Promise<void>

  reset: () => void
}

/**
 * Model Store
 */
export interface ModelStore {
  models: Model[]
  isLoading: boolean
  error: string | null
  fetchModels: () => Promise<void>
  addModel: (model: Model) => void
  deleteModel: (modelId: string) => Promise<void>
  getModelById: (modelId: string) => Model | undefined
}

/**
 * Dataset Store
 */
export interface DatasetStore {
  datasets: Dataset[]
  isLoading: boolean
  error: string | null
  fetchDatasets: () => Promise<void>
  addDataset: (dataset: Dataset) => void
  updateDataset: (datasetId: string, updates: Partial<Dataset>) => void
  deleteDataset: (datasetId: string) => Promise<void>
}

/**
 * Dataset Version Store
 */
export interface DatasetVersionStore {
  versions: DatasetVersion[]
  isLoading: boolean
  error: string | null
  fetchVersions: () => Promise<void>
  getVersionsByDatasetId: (datasetId: string) => DatasetVersion[]
  addVersion: (version: DatasetVersion) => void
  deleteVersionsByDatasetId: (datasetId: string) => Promise<void>
  replaceAllVersions: (versions: DatasetVersion[]) => void
}

/**
 * Fine-tuning Store
 */
export interface FineTuningStore {
  tasks: FineTuningTask[]
  selectedTask: FineTuningTask | null
  logs: FineTuningLog[]
  isLoading: boolean
  isSubmitting: boolean
  error: string | null
  fetchTasks: () => Promise<void>
  createTask: (payload: CreateFineTuningTaskPayload) => Promise<FineTuningTask>
  fetchTask: (taskId: string) => Promise<FineTuningTask | null>
  fetchLogs: (taskId: string) => Promise<void>
  cancelTask: (taskId: string) => Promise<void>
  retryTask: (taskId: string) => Promise<void>
  deleteTask: (taskId: string) => Promise<void>
  reset: () => void
}

/**
 * Create Dataset Form Store
 */
export interface CreateDatasetFormStore {
  datasetName: string
  description: string
  dataUsage: DataUsage
  dataFormat: DataFormat
  textGenerationType: TextGenerationType
  visualUnderstandingType: VisualUnderstandingType
  vectorizationType: VectorizationType
  version: string
  uploadType: "local" | "link" | null
  publicLink: string
  isUploading: boolean
  showProgressDialog: boolean
  uploadProgress: number
  currentFile: string
  uploadedCount: number

  setDatasetName: (name: string) => void
  setDescription: (description: string) => void
  setDataUsage: (usage: DataUsage) => void
  setDataFormat: (format: DataFormat) => void
  setTextGenerationType: (type: TextGenerationType) => void
  setVisualUnderstandingType: (type: VisualUnderstandingType) => void
  setVectorizationType: (type: VectorizationType) => void
  setVersion: (version: string) => void
  setUploadType: (type: "local" | "link" | null) => void
  setPublicLink: (link: string) => void
  setIsUploading: (isUploading: boolean) => void
  setShowProgressDialog: (show: boolean) => void
  setUploadProgress: (progress: number) => void
  setCurrentFile: (file: string) => void
  setUploadedCount: (count: number) => void
  handleDataFormatChange: (format: DataFormat) => void
  reset: () => void
}
