import { AppSidebar } from "@/src/components/app-sidebar"
import Image from "next/image"
import { SearchForm } from "@/src/components/search-form"
import { UserMenu } from "@/src/components/user-menu"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/src/components/ui/sidebar"

export default function WorkbenchLayout({ children }: { children: React.ReactNode }) {
    return (
      <>
            <style dangerouslySetInnerHTML={{__html: `
              /* 调整侧边栏位置，从绿色导航栏下方开始 */
              [data-slot="sidebar-container"] {
                top: 4rem !important; 
                /* 64px = 绿色导航栏高度 */
                height: calc(100vh - 4rem) !important;
              }
            `}} />
            <div className="relative">
                <nav className="bg-background h-16 w-full fixed top-0 left-0 right-0 z-50 border-b border-nav-border shadow-lg">
                    <div className="flex items-center justify-between gap-2 py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Image src="/tensor-os.png" alt="tensor-os" width={40} height={40} className="h-10" />
                        <span className="text-2xl font-bold">腾思OS</span>
                      </div>
                      <SearchForm />
                      <UserMenu />
                    </div>
                </nav>
                <div className="pt-16">
                    <SidebarProvider>
                        <AppSidebar />
                        <SidebarInset>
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
  