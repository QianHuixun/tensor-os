import { create } from 'zustand'
import axios from 'axios'
import { getBaseUrl } from '@/src/lib/urls/urls'
import type { FavoriteItem } from '@/src/lib/types/favorites'

interface FavoritesStore {
  favorites: FavoriteItem[]
  isLoading: boolean
  error: string | null
  fetchFavorites: () => Promise<void>
  addFavorite: (item: FavoriteItem) => Promise<void>
  removeFavorite: (url: string) => Promise<void>
  isFavorite: (url: string) => boolean
  toggleFavorite: (item: FavoriteItem) => Promise<void>
}

export const useFavoritesStore = create<FavoritesStore>((set, get) => ({
  favorites: [],
  isLoading: false,
  error: null,

  fetchFavorites: async () => {
    set({ isLoading: true, error: null })
    try {
      const response = await axios.get(`${getBaseUrl()}/api/favorites`)
      // 转换数据库格式到前端格式
      const favorites = response.data.map((fav: any) => ({
        title: fav.title,
        url: fav.url,
        icon: fav.icon || undefined,
        category: fav.category,
      }))
      set({ favorites, isLoading: false })
    } catch (error) {
      console.error('获取收藏失败:', error)
      set({ 
        error: error instanceof Error ? error.message : '获取收藏失败',
        isLoading: false 
      })
    }
  },

  addFavorite: async (item) => {
    try {
      const response = await axios.post(`${getBaseUrl()}/api/favorites`, item)
      const { favorites } = get()
      // 检查是否已存在（避免重复添加）
      if (!favorites.some((fav) => fav.url === item.url)) {
        set({ favorites: [...favorites, response.data] })
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        // 已收藏，忽略错误
        return
      }
      console.error('添加收藏失败:', error)
      throw error
    }
  },

  removeFavorite: async (url) => {
    try {
      await axios.delete(`${getBaseUrl()}/api/favorites?url=${encodeURIComponent(url)}`)
      set({ favorites: get().favorites.filter((fav) => fav.url !== url) })
    } catch (error) {
      console.error('删除收藏失败:', error)
      throw error
    }
  },

  isFavorite: (url) => {
    return get().favorites.some((fav) => fav.url === url)
  },

  toggleFavorite: async (item) => {
    const { isFavorite, addFavorite, removeFavorite } = get()
    if (isFavorite(item.url)) {
      await removeFavorite(item.url)
    } else {
      await addFavorite(item)
    }
  },
}))
