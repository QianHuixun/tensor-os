/**
 * 收藏相关类型定义
 */
export interface FavoriteItem {
  title: string
  url: string
  icon?: string
  category: string
}

export interface FavoritesStore {
  favorites: FavoriteItem[]
  isLoading: boolean
  error: string | null
  fetchFavorites: () => Promise<void>
  addFavorite: (item: FavoriteItem) => Promise<void>
  removeFavorite: (url: string) => Promise<void>
  isFavorite: (url: string) => boolean
  toggleFavorite: (item: FavoriteItem) => Promise<void>
}
