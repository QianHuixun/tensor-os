import * as React from "react"

import { cn } from "@/lib/utils"

type ProgressBarProps = React.ComponentProps<"progress"> & {
  value: number
}

function ProgressBar({ value, className, ...props }: ProgressBarProps) {
  const normalizedValue = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0

  return (
    <progress
      data-slot="progress-bar"
      className={cn("progress-bar", className)}
      value={normalizedValue}
      max={100}
      {...props}
    />
  )
}

export { ProgressBar }
