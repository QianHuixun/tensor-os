import * as React from "react"
import { 
  ChevronRight, 
  LayoutDashboard, 
  Rocket, 
  Sliders, 
  Box, 
  FlaskConical, 
  FileText, 
  Database,
  FileQuestion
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
import { Tenali_Ramakrishna } from "next/font/google"
import { IcBaselineCoPresent } from "@/src/components/icon/IcBaselineCoPresent"

// This is sample data.
const data = {
  versions: ["1.0.1", "1.1.0-alpha", "2.0.0-beta1"],
  navMain: [
    {
      title: "概念页",
      url: "#",
      items: [
        {
          title: "概念页",
          url: "/workbench/concept",
          icon: FileQuestion,
        },
      ],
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
        {
          title:"标注团队",
          url: "/workbench/dataprepara/labeling-team",
          icon: IcBaselineCoPresent,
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
          title: "模型精调",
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

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar {...props}>
      <SidebarHeader>
      </SidebarHeader>
      <SidebarContent className="gap-0">
        {/* We create a collapsible SidebarGroup for each parent. */}
        {data.navMain.map((item) => (
          <Collapsible
            key={item.title}
            title={item.title}
            defaultOpen
            className="group/collapsible"
          >
            <SidebarGroup>
              <SidebarGroupLabel
                asChild
                className="group/label text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-lg font-semibold"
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
                      return (
                        <SidebarMenuItem key={navItem.title}>
                          <SidebarMenuButton asChild isActive={navItem.isActive}>
                            <a href={navItem.url} className="flex items-center gap-2 text-base">
                              {Icon && <Icon className="h-5 w-5" />}
                              <span>{navItem.title}</span>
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
