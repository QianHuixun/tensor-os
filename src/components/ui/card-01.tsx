"use client"

import type * as React from "react"
import { CardContent, CardFooter } from "@/src/components/ui/card"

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
      className={`transition-colors hover:bg-muted/30 ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground">{createTime}</p>
        <h3 className="mt-2 text-xl font-semibold">{modelName}</h3>
        <p className="mb-1.5 text-sm text-muted-foreground">adjective</p>
        <p className="text-sm">
          well meaning and kindly.
          <br />
          {"\"a benevolent smile\""}
        </p>
      </CardContent>
      <CardFooter className="pt-0">
        <button
          type="button"
          onClick={handleDelete}
          className="inline-flex h-8 items-center rounded-md px-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
        >
          删除
        </button>
      </CardFooter>
    </div>
  )
}
