"use client"

import { useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useDatasetDetailsStore } from "@/src/lib/stores/dataset/dataset-details.store"

export function useDatasetDetails(datasetId: string) {
  const router = useRouter()
  const store = useDatasetDetailsStore()

  useEffect(() => {
    const load = async () => {
      const { notFound } = await store.loadDatasetAndVersions(datasetId)
      if (notFound) {
        router.back()
      }
    }
    load()
    return () => {
      useDatasetDetailsStore.getState().reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId])

  const handleCreateNewVersion = useCallback(() => {
    router.push(`/workbench/datamanagement/dataset/create-new-version?datasetId=${datasetId}`)
  }, [datasetId, router])

  const handleDeleteVersion = useCallback(async () => {
    await store.handleDeleteVersion(datasetId, () => {
      router.push("/workbench/datamanagement/dataset")
    })
  }, [datasetId, router, store])

  const reload = useCallback(async () => {
    const { notFound } = await store.loadDatasetAndVersions(datasetId)
    if (notFound) {
      router.back()
    }
  }, [datasetId, router, store])

  return {
    dataset: store.dataset,
    versions: store.versions,
    selectedVersion: store.selectedVersion,
    setSelectedVersion: store.setSelectedVersion,
    activeTab: store.activeTab,
    setActiveTab: store.setActiveTab,
    selectedFile: store.selectedFile,
    setSelectedFile: store.setSelectedFile,
    fileContent: store.fileContent,
    setFileContent: store.setFileContent,
    isLoadingContent: store.isLoadingContent,
    contentError: store.contentError,
    deleteDialogOpen: store.deleteDialogOpen,
    setDeleteDialogOpen: store.setDeleteDialogOpen,
    versionToDelete: store.versionToDelete,
    isDeleting: store.isDeleting,
    handleFileSelect: store.handleFileSelect,
    handleCreateNewVersion,
    handleDeleteVersionClick: store.handleDeleteVersionClick,
    handleDeleteVersion,
    reload,
  }
}
