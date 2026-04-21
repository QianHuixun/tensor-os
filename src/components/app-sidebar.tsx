"use client"

import * as React from "react"
import { 
  ChevronRight, 
  LayoutDashboard, 
  Sliders, 
  Box, 
  FlaskConical, 
  FileText, 
  Database,
} from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/src/components/ui/collapsible"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/src/components/ui/sidebar"
import { FavoriteButton } from "@/src/components/favorite-button"
import { useFavoritesStore } from "@/src/lib/stores/favorites/favorites.store"
import type { FavoriteItem } from "@/src/lib/types/favorites"
import type { NavItem, NavGroup } from "@/src/lib/types/navigation"

// This is sample data.
const data: { navMain: NavGroup[] } = {
  navMain: [
    {
      title: "我的收藏",
      url: "#",
      items: [],
    },
    {
      title: "数据准备",
      url:"#", 
      items: [
        {
          title:"数据标注",
          url:"/workbench/dataprepara/data-labeling",
          icon: FileText,
        },
        {
          title:"数据处理",
          url:"/workbench/dataprepara/data-process",
          icon: FileText,
        },
      ]
    },
    {
      title: "模型推理",
      url: "#",
      items: [
        {
          title: "在线推理",
          url: "/workbench/modelinfe/onlineinfe",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "模型定制",
      url: "#",
      items: [
        {
          title: "模型调优",
          url: "/workbench/customization/finetuning",
          icon: Sliders,
        },
        {
          title: "模型仓库",
          url: "/workbench/customization/modelrepo",
          icon: Box,
        },
        {
          title: "模型评测",
          url: "/workbench/customization/modeleva",
          icon: FlaskConical,
        },
      ],
    },
    {
      title: "数据管理",
      url: "#",
      items: [
        {
          title: "数据集",
          url: "/workbench/datamanagement/dataset",
          icon: FileText,
        },
        {
          title: "知识库",
          url: "/workbench/datamanagement/kb",
          icon: Database,
          isActive: false,
        },
      ],
    },
  ],
}

const STORAGE_KEY = "sidebar-groups-open"

function getInitialOpenState(titles: string[]): Record<string, boolean> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as Record<string, boolean>
      // 确保所有分组都有初始值（新增分组默认展开）
      const result: Record<string, boolean> = {}
      for (const title of titles) {
        result[title] = parsed[title] !== undefined ? parsed[title] : true
      }
      return result
    }
  } catch {
    // ignore
  }
  return Object.fromEntries(titles.map((t) => [t, true]))
}

// 图标名称到组件的映射
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  FileText,
  LayoutDashboard,
  Sliders,
  Box,
  FlaskConical,
  Database,
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { favorites, fetchFavorites } = useFavoritesStore()

  // 组件挂载时获取收藏列表
  React.useEffect(() => {
    fetchFavorites()
  }, [fetchFavorites])

  const groupTitles = data.navMain.map((g) => g.title)

  const [openState, setOpenState] = React.useState<Record<string, boolean>>(
    () => getInitialOpenState(groupTitles)
  )

  const handleOpenChange = (title: string, open: boolean) => {
    setOpenState((prev) => {
      const next = { ...prev, [title]: open }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  // 构建导航数据，动态更新"我的收藏"
  const navMain = React.useMemo(() => {
    return data.navMain.map((item): NavGroup => {
      if (item.title === "我的收藏") {
        return {
          ...item,
          items: favorites.length > 0
            ? favorites.map((fav): NavItem => ({
                title: fav.title,
                url: fav.url,
                icon: fav.icon ? iconMap[fav.icon] : undefined,
                isActive: false,
              }))
            : [
                {
                  title: "暂无收藏",
                  url: "#",
                  isActive: false,
                },
              ],
        }
      }
      return item
    })
  }, [favorites])

  return (
    <Sidebar {...props}>
      <SidebarHeader>
      </SidebarHeader>
      <SidebarContent className="gap-0">
        {/* We create a collapsible SidebarGroup for each parent. */}
        {navMain.map((item) => (
          <Collapsible
            key={item.title}
            title={item.title}
            open={openState[item.title] ?? true}
            onOpenChange={(open) => handleOpenChange(item.title, open)}
            className="group/collapsible"
          >
            <SidebarGroup>
              <SidebarGroupLabel
                asChild
                className="group/label text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-base font-normal"
              >
                <CollapsibleTrigger>
                  {item.title}{" "}
                  <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
                </CollapsibleTrigger>
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {item.items.map((navItem) => {
                      const Icon = navItem.icon
                      // 跳过空项和占位项
                      if (!navItem.title || navItem.title === "暂无收藏" || !navItem.url || navItem.url === "#") {
                        return (
                          <SidebarMenuItem key={navItem.title || "empty"}>
                            <SidebarMenuButton asChild disabled>
                              <span className="flex items-center gap-2 text-xl text-muted-foreground">
                                {navItem.title}
                              </span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        )
                      }
                      
                      // 获取图标名称（用于存储）
                      const iconName = Object.keys(iconMap).find(
                        (key) => iconMap[key] === navItem.icon
                      ) || ""
                      
                      const favoriteItem: FavoriteItem = {
                        title: navItem.title,
                        url: navItem.url,
                        icon: iconName,
                        category: item.title,
                      }

                      return (
                        <SidebarMenuItem key={navItem.title}>
                          <SidebarMenuButton 
                            asChild 
                            isActive={navItem.isActive}
                            className="group/item"
                          >
                            <a href={navItem.url} className="flex items-center gap-2 text-xl font-bold w-full">
                              {Icon && <Icon className="h-5 w-5" />}
                              <span className="flex-1">{navItem.title}</span>
                              <FavoriteButton item={favoriteItem} />
                            </a>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      )
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}

