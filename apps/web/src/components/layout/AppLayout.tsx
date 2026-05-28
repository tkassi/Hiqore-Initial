import { useState } from "react"
import { Outlet } from "react-router-dom"
import { Header } from "./Header"
import { Sidebar } from "./Sidebar"

export function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-background">
      <Header
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        className={sidebarCollapsed ? "lg:left-16" : "lg:left-64"}
      />
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
      />
      <main
        className={
          sidebarCollapsed
            ? "ml-16 pt-16 p-6 transition-all"
            : "ml-64 pt-16 p-6 transition-all"
        }
      >
        <Outlet />
      </main>
    </div>
  )
}
