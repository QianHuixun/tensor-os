import { AppSidebar } from "@/src/components/app-sidebar"
import Image from "next/image"
import { UserMenu } from "@/src/components/user-menu"
import { Bell, Search } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/src/components/ui/sidebar"

export default function WorkbenchLayout({ children }: { children: React.ReactNode }) {
    return (
      <>
            <div className="relative">
                <nav className="fixed top-0 left-0 right-0 z-50 h-16 w-full border-b border-[#e6eaf0] bg-[#fbfcfe]/95 shadow-[0_1px_8px_rgba(15,23,42,0.05)] backdrop-blur">
                    <div className="relative flex h-full items-center justify-between gap-4 px-4">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Image src="/tensor-os.png" alt="tensor-os" width={32} height={32} className="h-8 w-8 rounded-[4px]" />
                        <span className="truncate text-[17px] font-bold text-[#171c26]">腾思 OS</span>
                      </div>
                      <div className="pointer-events-none absolute left-1/2 hidden w-[min(32rem,42vw)] -translate-x-1/2 lg:block">
                        <div className="pointer-events-auto flex h-9 items-center gap-2 rounded-[4px] border border-[#dfe5ee] bg-white px-3 text-[#7a8495] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                          <Search className="size-4 shrink-0" />
                          <input
                            aria-label="全局搜索"
                            placeholder="全局搜索"
                            className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-[#273142] outline-none placeholder:text-[#9aa4b2]"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          aria-label="通知"
                          variant="ghost"
                          size="icon-sm"
                          className="rounded-[4px] text-[#5c6677] hover:bg-[#eef4ff] hover:text-[#1f2937]"
                        >
                          <Bell className="size-4" />
                        </Button>
                        <UserMenu />
                      </div>
                    </div>
                </nav>
                <div className="pt-16">
                    <SidebarProvider className="[--sidebar-width:14rem] [--sidebar-width-icon:3rem]">
                        <AppSidebar />
                        <SidebarInset className="relative">
                            <SidebarTrigger className="absolute -left-[1px] top-1/2 z-50 hidden h-12 w-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-[6px] border border-l-0 border-[#dfe5ee] bg-white p-0 text-[#6f7a8c] shadow-[0_2px_6px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#eef4ff] md:flex [&>svg]:size-3.5" />
                            <div className="flex h-12 shrink-0 items-center border-b border-[#e6eaf0] px-4 md:hidden">
                                <SidebarTrigger className="-ml-1" />
                            </div>
                            <div className="flex flex-1 flex-col gap-4 p-4">
                                {children}
                            </div>
                        </SidebarInset>
                    </SidebarProvider>
                </div>
            </div>
      </>
    )
  }
