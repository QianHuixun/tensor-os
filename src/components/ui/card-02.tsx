"use client"

import { CardContent } from "@/src/components/ui/card"
import { Box, CalendarDays } from "lucide-react"

export default function Cardn2({
  modelName,
  createTime,
}: {
  modelName: string
  createTime: string
}) {
  return (
    <CardContent className="px-4 py-4">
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
      <p className="mt-3 text-[13px] leading-5 text-[#697386]">
        自定义模型资产详情。
      </p>
    </CardContent>
  )
}
