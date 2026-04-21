"use client"

import { useCallback, useEffect } from "react"
import { FileNode } from "@/src/lib/types"
import { useModelCardStore } from "@/src/lib/stores/model/model-card.store"
import { formatFileSize } from "@/src/lib/utils/formatfilesize"

export function useModelCard(modelId: string) {
  const store = useModelCardStore()

  useEffect(() => {
    store.loadModelData(modelId)
    return () => {
      useModelCardStore.getState().reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelId])

  const renderFileNode = useCallback(
    (node: FileNode) => {
      const isExpanded = store.expandedFolders.has(node.path)
      const hasChildren = node.children && node.children.length > 0

      return (
        <div key={node.path} className="select-none">
          <div
            className={`flex items-center gap-2 rounded py-1 px-2 pl-2 hover:bg-muted/30 cursor-pointer ${
              node.type === "folder" ? "font-medium" : ""
            }`}
            onClick={() => node.type === "folder" && store.toggleFolder(node.path)}
          >
            {node.type === "folder" ? (
              <>
                {hasChildren ? (
                  <span className="text-muted-foreground">{isExpanded ? "v" : ">"}</span>
                ) : (
                  <div className="w-4 h-4" />
                )}
                <span className="text-sm">{node.name}</span>
              </>
            ) : (
              <>
                <div className="w-4 h-4" />
                <span className="text-sm text-foreground/80">{node.name}</span>
                {node.size !== undefined && (
                  <span className="text-xs text-muted-foreground ml-auto">{formatFileSize(node.size)}</span>
                )}
              </>
            )}
          </div>
          {node.type === "folder" && hasChildren && isExpanded && (
            <div className="pl-5">{node.children!.map((child) => renderFileNode(child))}</div>
          )}
        </div>
      )
    },
    [store.expandedFolders, store.toggleFolder]
  )

  return {
    activeTab: store.activeTab,
    setActiveTab: store.setActiveTab,
    model: store.model,
    fileTree: store.fileTree,
    renderFileNode,
    fileList: store.fileList,
    selectedFile: store.selectedFile,
    setSelectedFile: store.setSelectedFile,
    isDetailDialogOpen: store.isDetailDialogOpen,
    setIsDetailDialogOpen: store.setIsDetailDialogOpen,
    fileContent: store.fileContent,
    isLoadingContent: store.isLoadingContent,
    contentError: store.contentError,
    readmeContent: store.readmeContent,
    isLoadingReadme: store.isLoadingReadme,
    branches: store.branches,
    selectedBranch: store.selectedBranch,
    isBranchDropdownOpen: store.isBranchDropdownOpen,
    setIsBranchDropdownOpen: store.setIsBranchDropdownOpen,
    commitCount: store.commitCount,
    isLoadingCommits: store.isLoadingCommits,
    commits: store.commits,
    isCommitsDialogOpen: store.isCommitsDialogOpen,
    setIsCommitsDialogOpen: store.setIsCommitsDialogOpen,
    handleOpenDetail: store.handleOpenDetail,
    handleBranchChange: store.handleBranchChange,
    handleOpenCommitsDialog: store.handleOpenCommitsDialog,
  }
}
