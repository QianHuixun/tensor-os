import type { LucideIcon } from "lucide-react"

/**
 * 导航相关类型定义
 */
export interface NavItem {
  title: string
  url: string
  icon?: React.ComponentType<{ className?: string }> | LucideIcon
  isActive?: boolean
}

export interface NavGroup {
  title: string
  url: string
  items: NavItem[]
}
