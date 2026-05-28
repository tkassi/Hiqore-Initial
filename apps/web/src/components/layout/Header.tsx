import { useTranslation } from "react-i18next"
import { useNavigate, useLocation } from "react-router-dom"
import { Menu, Bell, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher"
import { DarkModeToggle } from "@/components/common/DarkModeToggle"
import { useAuthStore } from "@/stores/auth.store"
import { cn } from "@/lib/utils"

interface HeaderProps {
  onToggleSidebar: () => void
  className?: string
}

export function Header({ onToggleSidebar, className }: HeaderProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const breadcrumbs = useBreadcrumbs(location.pathname)

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-40 h-16 border-b bg-card/80 backdrop-blur-md",
        className
      )}
    >
      <div className="flex h-full items-center justify-between px-4">
        {/* Left */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden items-center gap-1 text-sm text-muted-foreground md:flex">
            {breadcrumbs.map((crumb, i) => (
              <span key={crumb.path} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3 w-3" />}
                <button
                  onClick={() => navigate(crumb.path)}
                  className="hover:text-foreground transition-colors"
                >
                  {crumb.label}
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Center */}
        <h2 className="absolute left-1/2 -translate-x-1/2 text-base font-semibold hidden md:block">
          {breadcrumbs[breadcrumbs.length - 1]?.label}
        </h2>

        {/* Right */}
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <DarkModeToggle />

          {/* Notifications */}
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger-500" />
          </Button>

          {/* Avatar */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2 px-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary-100 text-primary-700 text-xs">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden text-sm font-medium lg:inline">
                  {user?.firstName} {user?.lastName}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/settings")}>
                {t("common:profile")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/settings")}>
                {t("common:settings")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout()}>
                {t("common:logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

function useBreadcrumbs(pathname: string) {
  const { t } = useTranslation()
  const crumbs: { label: string; path: string }[] = []

  crumbs.push({ label: t("common:breadcrumb.dashboard"), path: "/dashboard" })

  if (pathname.startsWith("/rh/salaries")) {
    crumbs.push({ label: t("common:breadcrumb.employees"), path: "/rh/salaries" })
  }
  if (pathname.includes("/rh/salaries/new")) {
    crumbs.push({ label: t("common:breadcrumb.newEmployee"), path: pathname })
  } else if (/\/rh\/salaries\/[^/]+/.test(pathname)) {
    crumbs.push({ label: t("common:breadcrumb.employee"), path: pathname })
  }
  if (pathname.startsWith("/settings")) {
    crumbs.push({ label: t("common:breadcrumb.settings"), path: "/settings" })
  }

  return crumbs
}
