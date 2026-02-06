"use client"

import { useRouter } from "next/navigation"
import { LogOut, User } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { Avatar, AvatarImage } from "@/src/components/ui/avatar"
import { authClient } from "@/src/app/api/auth/[...all]/auth-client"

export function UserMenu() {
  const router = useRouter()

  const handleSignOut = async () => {
    try {
      console.log("开始退出登录...")
      console.log("Auth Client baseURL:", authClient.$fetch.baseURL || "未设置")
      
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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background focus:ring-ring rounded-full">
          <Avatar className="cursor-pointer hover:opacity-80 transition-opacity">
            <AvatarImage src="/globe.svg" alt="用户" width={40} height={40}/>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>我的账户</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {/* <DropdownMenuItem>
          <User className="mr-2 h-4 w-4" />
          <span>个人资料</span>
        </DropdownMenuItem> */}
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
  )
}
