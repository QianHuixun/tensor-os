"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ImagePlus, LogOut } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar"
import { authClient } from "@/src/app/api/auth/[...all]/auth-client"
import { AvatarSettingsDialog } from "@/src/components/avatar-settings-dialog"
import { useUserAvatarStore } from "@/src/lib/stores/user/user-avatar.store"

export function UserMenu() {
  const router = useRouter()
  const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false)
  const { data: sessionData } = authClient.useSession()
  const {
    imageUrl,
    isUploading,
    error,
    fetchAvatar,
    uploadAvatar,
    removeAvatar,
    clearError,
  } = useUserAvatarStore()

  useEffect(() => {
    void fetchAvatar()
  }, [fetchAvatar])

  const avatarFallbackText = useMemo(() => {
    const source = sessionData?.user?.name || sessionData?.user?.email || "用户"
    return source.trim().charAt(0).toUpperCase()
  }, [sessionData?.user?.email, sessionData?.user?.name])

  const handleSignOut = async () => {
    try {
      console.log("开始退出登录...")
      
      await authClient.signOut()
      
      console.log("退出登录成功，跳转到登录页")
      router.push("/login")
      router.refresh()
    } catch (error) {
      console.error("退出登录失败:", error)
      
      // 即使 signOut API 调用失败，也尝试清除本地状态并跳转
      if (error instanceof Error) {
        console.error("错误详情:", error.message)
        
        // 如果是网络错误，可能是 baseURL 配置问题
        if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
          console.warn("网络请求失败，尝试强制退出...")
        }
      }
      
      // 无论如何都跳转到登录页
      router.push("/login")
      router.refresh()
    }
  }

  const handleDialogOpen = async () => {
    clearError()
    await fetchAvatar()
    setIsAvatarDialogOpen(true)
  }

  const handleAvatarUpload = async (file: File) => {
    await uploadAvatar(file)
  }

  const handleAvatarReset = async () => {
    await removeAvatar()
  }

  const handleMenuOpenChange = (open: boolean) => {
    if (open) {
      void fetchAvatar()
    }
  }

  return (
    <>
      <DropdownMenu onOpenChange={handleMenuOpenChange}>
        <DropdownMenuTrigger asChild>
          <button
            aria-label="用户菜单"
            className="flex items-center rounded-full outline-none focus:ring-2 focus:ring-ring/40 focus:ring-offset-2 focus:ring-offset-background"
          >
            <Avatar className="size-8 cursor-pointer border border-[#dfe5ee] transition-opacity hover:opacity-80">
              <AvatarImage data-testid="user-avatar-image" src={imageUrl ?? undefined} alt="用户头像" />
              <AvatarFallback data-testid="user-avatar-fallback">{avatarFallbackText}</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>我的账户</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void handleDialogOpen()} className="cursor-pointer">
            <ImagePlus className="mr-2 h-4 w-4" />
            <span>设置头像</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleSignOut}
            variant="destructive"
            className="cursor-pointer"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>退出登录</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AvatarSettingsDialog
        open={isAvatarDialogOpen}
        onOpenChange={setIsAvatarDialogOpen}
        avatarUrl={imageUrl}
        fallbackText={avatarFallbackText}
        error={error}
        isUploading={isUploading}
        onUpload={handleAvatarUpload}
        onReset={handleAvatarReset}
        onClearError={clearError}
      />
    </>
  )
}
