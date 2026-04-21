"use client"

import { useEffect, useRef, useState } from "react"
import { Search, ChevronRight } from "lucide-react"
import { Input } from "@/src/components/ui/input"
import type { Dataset, DatasetVersion } from "@/src/lib/types"

export type SelectedDatasetVersion = {
  datasetId: string
  datasetName: string
  version: string
}

type DatasetVersionSelectorProps = {
  datasets: Dataset[]
  versions: DatasetVersion[]
  selected: SelectedDatasetVersion[]
  onSelectionChange: (items: SelectedDatasetVersion[]) => void
  placeholder?: string
}

export function DatasetVersionSelector({
  datasets,
  versions,
  selected,
  onSelectionChange,
  placeholder = "请选择",
}: DatasetVersionSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [hoveredDatasetId, setHoveredDatasetId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isOpen])

  const filteredDatasets = datasets.filter((dataset) =>
    dataset.name.toLowerCase().includes(search.toLowerCase())
  )
  const displayVersions = hoveredDatasetId
    ? versions.filter((version) => version.datasetId === hoveredDatasetId)
    : []
  const hoveredDataset = datasets.find((dataset) => dataset.id === hoveredDatasetId) ?? null

  const isVersionSelected = (datasetId: string, version: string) =>
    selected.some((item) => item.datasetId === datasetId && item.version === version)

  const getDatasetVersionCount = (datasetId: string) =>
    versions.filter((version) => version.datasetId === datasetId).length

  const getDatasetSelectedCount = (datasetId: string) =>
    selected.filter((item) => item.datasetId === datasetId).length

  const isDatasetFullySelected = (datasetId: string) => {
    const totalVersionCount = getDatasetVersionCount(datasetId)
    return totalVersionCount > 0 && getDatasetSelectedCount(datasetId) === totalVersionCount
  }

  const isDatasetPartiallySelected = (datasetId: string) => {
    const selectedCount = getDatasetSelectedCount(datasetId)
    return selectedCount > 0 && !isDatasetFullySelected(datasetId)
  }

  const toggleVersion = (datasetId: string, datasetName: string, version: string) => {
    if (isVersionSelected(datasetId, version)) {
      onSelectionChange(
        selected.filter((item) => !(item.datasetId === datasetId && item.version === version))
      )
      return
    }

    onSelectionChange([...selected, { datasetId, datasetName, version }])
  }

  const toggleDataset = (dataset: Dataset) => {
    const datasetVersions = versions.filter((version) => version.datasetId === dataset.id)
    if (datasetVersions.length === 0) {
      return
    }

    if (isDatasetFullySelected(dataset.id)) {
      onSelectionChange(selected.filter((item) => item.datasetId !== dataset.id))
      return
    }

    const existingVersions = new Set(
      selected.filter((item) => item.datasetId === dataset.id).map((item) => item.version)
    )
    const versionsToAdd = datasetVersions
      .filter((version) => !existingVersions.has(version.version))
      .map((version) => ({
        datasetId: dataset.id,
        datasetName: dataset.name,
        version: version.version,
      }))

    onSelectionChange([...selected, ...versionsToAdd])
  }

  const displayText = selected.map((item) => `${item.datasetName}(${item.version})`).join(", ")

  return (
    <div className="relative" ref={containerRef}>
      <Input
        placeholder={placeholder}
        value={displayText}
        readOnly
        className="cursor-pointer"
        onClick={() => setIsOpen((prev) => !prev)}
      />
      {isOpen && (
        <div className="absolute left-0 top-full z-20 mt-1 w-full rounded-[6px] border border-[#e6eaf0] bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-[#e6eaf0] px-3 py-2">
            <Search className="size-4 flex-shrink-0 text-[#8b95a6]" />
            <input
              type="text"
              placeholder="搜索数据集"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="flex-1 bg-transparent text-[13px] text-[#273142] outline-none placeholder:text-[#8b95a6]"
            />
          </div>
          <div className="flex" style={{ minHeight: "180px", maxHeight: "260px" }}>
            <div className="w-1/2 overflow-y-auto border-r border-[#e6eaf0]">
              {filteredDatasets.length === 0 ? (
                <div className="px-4 py-3 text-[13px] text-[#697386]">暂无数据集</div>
              ) : (
                filteredDatasets.map((dataset) => (
                  <div
                    key={dataset.id}
                    onMouseEnter={() => setHoveredDatasetId(dataset.id)}
                    className={[
                      "flex cursor-pointer items-center gap-2 px-3 py-2 transition-colors hover:bg-[#eef4ff]",
                      hoveredDatasetId === dataset.id ? "bg-[#eef4ff]" : "",
                    ].join(" ")}
                  >
                    <input
                      type="checkbox"
                      checked={isDatasetFullySelected(dataset.id)}
                      ref={(element) => {
                        if (element) {
                          element.indeterminate = isDatasetPartiallySelected(dataset.id)
                        }
                      }}
                      onChange={() => toggleDataset(dataset)}
                      onClick={(event) => event.stopPropagation()}
                      className="size-4 flex-shrink-0 accent-[#155db8]"
                    />
                    <span className="flex-1 truncate text-[13px] text-[#4f5b6f]">{dataset.name}</span>
                    <ChevronRight className="size-3 flex-shrink-0 text-[#8b95a6]" />
                  </div>
                ))
              )}
            </div>
            <div className="w-1/2 overflow-y-auto">
              {hoveredDatasetId === null ? (
                <div className="px-4 py-3 text-xs text-[#697386]">悬停数据集查看版本</div>
              ) : displayVersions.length === 0 ? (
                <div className="px-4 py-3 text-[13px] text-[#697386]">暂无版本</div>
              ) : (
                displayVersions.map((version) => (
                  <div
                    key={version.version}
                    className="flex cursor-pointer items-center gap-2 px-3 py-2 transition-colors hover:bg-[#eef4ff]"
                    onClick={() =>
                      toggleVersion(version.datasetId, hoveredDataset?.name ?? "", version.version)
                    }
                  >
                    <input
                      type="checkbox"
                      checked={isVersionSelected(version.datasetId, version.version)}
                      onChange={() => {}}
                      className="size-4 flex-shrink-0 accent-[#155db8]"
                    />
                    <span className="text-[13px] text-[#4f5b6f]">
                      {version.version}
                      {hoveredDataset?.dataVolume != null
                        ? ` (数据量: ${hoveredDataset.dataVolume})`
                        : ""}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
