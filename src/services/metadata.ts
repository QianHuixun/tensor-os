import { apiClient } from "@/src/lib/request/api"
import type { Dataset, DatasetVersion, Model } from "@/src/lib/types"

const MODEL_REPO_ENDPOINT = "/api/model-repo"
const DATASETS_ENDPOINT = "/api/datasets"
const DATASET_VERSIONS_ENDPOINT = "/api/dataset-versions"

export async function getModels(): Promise<Model[]> {
  const response = await apiClient.get<Model[]>(MODEL_REPO_ENDPOINT)
  return response.data || []
}

export async function replaceModels(models: Model[]): Promise<void> {
  await apiClient.put(MODEL_REPO_ENDPOINT, { items: models })
}

export async function getDatasets(): Promise<Dataset[]> {
  const response = await apiClient.get<Dataset[]>(DATASETS_ENDPOINT)
  return response.data || []
}

export async function replaceDatasets(datasets: Dataset[]): Promise<void> {
  await apiClient.put(DATASETS_ENDPOINT, { items: datasets })
}

export async function getDatasetVersions(): Promise<DatasetVersion[]> {
  const response = await apiClient.get<DatasetVersion[]>(DATASET_VERSIONS_ENDPOINT)
  return response.data || []
}

export async function replaceDatasetVersions(versions: DatasetVersion[]): Promise<void> {
  await apiClient.put(DATASET_VERSIONS_ENDPOINT, { items: versions })
}
