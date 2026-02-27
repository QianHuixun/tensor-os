"use client"

import { CardContent } from "@/src/components/ui/card"

export default function Cardn2({
  modelName,
  createTime,
}: {
  modelName: string
  createTime: string
}) {
  return (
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
  )
}
