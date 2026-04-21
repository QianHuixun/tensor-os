"use client"

import type * as React from "react"
import { CardContent, CardFooter } from "@/src/components/ui/card"
import { Box, CalendarDays, Trash2 } from "lucide-react"

export default function Cardn1({
  modelName,
  createTime,
  onDelete,
  onClick,
}: {
  modelName: string
  createTime: string
  onDelete?: () => void
  onClick?: () => void
}) {
  const handleDelete = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    if (onDelete) {
      if (window.confirm(`确定要删除模型 "${modelName}" 吗？`)) {
        onDelete()
      }
    }
  }

  const handleClick = () => {
    if (onClick) {
      onClick()
    }
  }

  return (
    <div
      onClick={handleClick}
      className={`transition-colors hover:bg-[#fbfcfe] ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      <CardContent className="px-4 pt-4">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-[6px] border border-[#dbe7f6] bg-[#eef4ff] text-[#155db8]">
            <Box className="size-4" />
          </div>
          <span className="rounded-[4px] border border-[#dce8d8] bg-[#f2fbef] px-2 py-0.5 text-xs font-medium text-[#347a31]">
            可用
          </span>
        </div>
        <h3 className="truncate text-[15px] font-semibold text-[#171c26]">{modelName}</h3>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-[#697386]">
          <CalendarDays className="size-3.5" />
          <span>{createTime}</span>
        </div>
        <p className="mt-3 line-clamp-2 text-[13px] leading-5 text-[#697386]">
          自定义模型资产，可进入详情查看文件、版本与部署信息。
        </p>
      </CardContent>
      <CardFooter className="px-4 pb-4 pt-3">
        <button
          type="button"
          onClick={handleDelete}
          className="inline-flex h-8 items-center gap-1.5 rounded-[4px] px-2 text-[13px] font-medium text-[#b42318] transition-colors hover:bg-[#fff0ee]"
        >
          <Trash2 className="size-3.5" />
          删除
        </button>
      </CardFooter>
    </div>
  )
}
