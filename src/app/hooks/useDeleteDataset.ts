import React from "react"
import type { Dataset } from "@/src/lib/types"
import { getStorageConfig } from "../storage/config/storageconfig"
import { S3Provider } from "../storage/provider/s3"
import { getDatasets, getDatasetVersions, replaceDatasets, replaceDatasetVersions } from "@/src/services/metadata"

export function useDeleteDataset(
  datasets: Dataset[],
  setDatasets: React.Dispatch<React.SetStateAction<Dataset[]>>
) {
  const handleDeleteDataset = React.useCallback(
    async (datasetId: string) => {
      if (typeof window === "undefined") return
      if (!confirm("确定要删除该数据集吗？此操作不可恢复。")) {
        return
      }

      try {
        const datasetToDelete = datasets.find((dataset) => dataset.id === datasetId)
        if (!datasetToDelete) {
          return
        }

        if (datasetToDelete.uploadType === "local") {
          try {
            const storageConfig = getStorageConfig()
            const s3Provider = new S3Provider(storageConfig)
            const allFilesToDelete: Array<{ fileName: string; fileKey: string }> = []

            if (datasetToDelete.files && datasetToDelete.files.length > 0) {
              datasetToDelete.files.forEach((file) => {
                if (file.fileKey) {
                  allFilesToDelete.push({
                    fileName: file.fileName,
                    fileKey: file.fileKey,
                  })
                }
              })
            }

            const versions = await getDatasetVersions()
            const datasetVersions = versions.filter((v) => {
              if (v.datasetId) {
                return v.datasetId === datasetId
              }
              if (v.uploadType === "local" && v.files && v.files.length > 0) {
                const firstFileKey = v.files[0].fileKey
                if (firstFileKey && firstFileKey.startsWith(`datasets/${datasetToDelete.name}/`)) {
                  return true
                }
              }
              return false
            })

            datasetVersions.forEach((version) => {
              if (version.files && version.files.length > 0) {
                version.files.forEach((file) => {
                  if (file.fileKey && !allFilesToDelete.some((f) => f.fileKey === file.fileKey)) {
                    allFilesToDelete.push({
                      fileName: file.fileName,
                      fileKey: file.fileKey,
                    })
                  }
                })
              }
            })

            const remainingVersions = versions.filter((v) => {
              if (v.datasetId) {
                return v.datasetId !== datasetId
              }
              if (v.uploadType === "local" && v.files && v.files.length > 0) {
                const firstFileKey = v.files[0].fileKey
                if (firstFileKey && firstFileKey.startsWith(`datasets/${datasetToDelete.name}/`)) {
                  return false
                }
              }
              return true
            })
            await replaceDatasetVersions(remainingVersions)

            if (allFilesToDelete.length > 0) {
              const deletePromises = allFilesToDelete.map(async (file) => {
                try {
                  await s3Provider.deleteFile(file.fileKey)
                  console.log("✓ S3 文件删除成功:", file.fileKey)
                  return { success: true, file: file.fileName, key: file.fileKey }
                } catch (error) {
                  console.error(`✗ 删除文件失败 ${file.fileKey}:`, error)
                  return {
                    success: false,
                    file: file.fileName,
                    key: file.fileKey,
                    error: error instanceof Error ? error.message : String(error),
                  }
                }
              })

              const results = await Promise.all(deletePromises)
              const successCount = results.filter((r) => r.success).length
              const failedResults = results.filter((r) => !r.success)

              if (failedResults.length > 0) {
                alert(
                  `警告：成功删除 ${successCount}/${allFilesToDelete.length} 个文件，部分文件删除失败。\n\n失败的文件:\n${failedResults
                    .map((r) => `- ${r.file}`)
                    .join("\n")}\n\n请检查控制台日志获取详细信息。`
                )
              }
            }
          } catch (s3Error) {
            console.error("删除S3文件时出错:", s3Error)
            const errorMessage = s3Error instanceof Error ? s3Error.message : "未知错误"
            alert(`删除S3文件时出错: ${errorMessage}\n\n数据集信息已从列表中移除，但S3文件可能未完全删除，请手动检查。`)
          }
        } else {
          try {
            const versions = await getDatasetVersions()
            const remainingVersions = versions.filter((v) => {
              if (v.datasetId) {
                return v.datasetId !== datasetId
              }
              return true
            })
            await replaceDatasetVersions(remainingVersions)
          } catch (error) {
            console.error("删除版本数据失败:", error)
          }
        }

        const updatedDatasets = datasets.filter((dataset) => dataset.id !== datasetId)
        setDatasets(updatedDatasets)
        await replaceDatasets(updatedDatasets)

        window.dispatchEvent(new Event("datasetsUpdated"))
      } catch (error) {
        console.error("删除数据集失败:", error)
        alert("删除数据集失败，请重试")
        try {
          const latestDatasets = await getDatasets()
          setDatasets(latestDatasets)
        } catch (reloadError) {
          console.error("Failed to reload datasets:", reloadError)
        }
      }
    },
    [datasets, setDatasets]
  )

  return {
    handleDeleteDataset,
  }
}
