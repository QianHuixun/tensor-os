"use client"

import * as React from "react"
import { LucideBookmarkPlus } from "@/src/components/icon/LucideBookmarkPlus"
import { LucideBookmarkMinus } from "@/src/components/icon/LucideBookmarkMinus"
import { useFavoritesStore } from "@/src/lib/stores/favorites/favorites.store"
import type { FavoriteButtonProps } from "@/src/lib/types/components"
import { cn } from "@/lib/utils"

export function FavoriteButton({ item, className }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavoritesStore()
  const [isLoading, setIsLoading] = React.useState(false)
  const favorite = isFavorite(item.url)

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (isLoading) return
    
    setIsLoading(true)
    try {
      await toggleFavorite(item)
    } catch (error) {
      console.error('切换收藏状态失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      className={cn(
        "opacity-0 group-hover/item:opacity-100 transition-opacity p-1 rounded hover:bg-sidebar-accent shrink-0",
        className
      )}
      aria-label={favorite ? "取消收藏" : "收藏"}
    >
      {favorite ? (
        <LucideBookmarkMinus className="h-4 w-4 text-sidebar-foreground" />
      ) : (
        <LucideBookmarkPlus className="h-4 w-4 text-sidebar-foreground" />
      )}
    </button>
  )
}
