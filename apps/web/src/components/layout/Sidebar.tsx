import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import {
  Users,
  LayoutDashboard,
  Settings,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  UserPlus,
  FileText,
  Monitor,
  Database,
  Banknote,
  Calculator,
  Code2,
  Receipt,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/stores/auth.store"

interface MenuItem {
  id: string
  label: string
  icon: React.ReactNode
  path?: string
  disabled?: boolean
  children?: MenuItem[]
  roles?: string[]
}

// FIX: menu complet avec tous les écrans développés dans l'app
const menuItems: MenuItem[] = [
  {
    id: "reporting",
    label: "Reporting",
    icon: <LayoutDashboard className="h-4 w-4" />,
    children: [
      {
        id: "dashboard",
        label: "Tableau de bord",
        icon: <LayoutDashboard className="h-4 w-4" />,
        path: "/dashboard",
      },
    ],
  },
  {
    id: "rh",
    label: "RH",
    icon: <Users className="h-4 w-4" />,
    children: [
      {
        id: "employees",
        label: "Liste des salariés",
        icon: <Users className="h-4 w-4" />,
        path: "/rh/salaries",
      },
      {
        id: "new-employee",
        label: "Nouveau salarié",
        icon: <UserPlus className="h-4 w-4" />,
        path: "/rh/salaries/new",
      },
      {
        id: "employee-detail",
        label: "Fiche salarié",
        icon: <FileText className="h-4 w-4" />,
        path: "/rh/salaries/:id",
        disabled: true,
      },
    ],
  },
  {
    id: "paie",
    label: "Paie",
    icon: <Banknote className="h-4 w-4" />,
    roles: ["ADMIN", "DRH", "RH_MANAGER", "RH_GESTIONNAIRE"],
    children: [
      {
        id: "bulletins",
        label: "Bulletins de paie",
        icon: <Banknote className="h-4 w-4" />,
        path: "/paie/bullets",
      },
      {
        id: "simulation",
        label: "Simulation",
        icon: <Calculator className="h-4 w-4" />,
        path: "/paie/simulation",
      },
      {
        id: "regles",
        label: "Règles de calcul",
        icon: <Code2 className="h-4 w-4" />,
        path: "/paie/regles",
        roles: ["ADMIN", "DRH", "RH_MANAGER"],
      },
      {
        id: "cotisations",
        label: "Cotisations",
        icon: <Receipt className="h-4 w-4" />,
        path: "/paie/cotisations",
        roles: ["ADMIN", "DRH", "RH_MANAGER"],
      },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    icon: <Settings className="h-4 w-4" />,
    roles: ["ADMIN", "DRH"],
    children: [
      {
        id: "settings",
        label: "Paramètres",
        icon: <Settings className="h-4 w-4" />,
        path: "/settings",
      },
      {
        id: "screens",
        label: "Écrans",
        icon: <Monitor className="h-4 w-4" />,
        path: "/settings/screens",
        disabled: true,
      },
      {
        id: "references",
        label: "Référentiels",
        icon: <Database className="h-4 w-4" />,
        path: "/settings/references",
        disabled: true,
      },
    ],
  },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuthStore()
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    reporting: true,
    rh: true,
    paie: true,
  })

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const visibleItems = menuItems.filter(
    (item) => !item.roles || item.roles.includes(user?.role ?? "")
  )

  // FIX: active state pour les routes avec paramètres (:id)
  const isActive = (path?: string) => {
    if (!path) return false
    if (path.includes(":")) {
      const base = path.split("/:")[0]
      return location.pathname.startsWith(base)
    }
    return location.pathname === path
  }

  return (
    <aside
      className={cn(
        "fixed top-16 bottom-0 left-0 z-30 flex flex-col border-r bg-card transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex items-center justify-end p-2">
        <Button variant="ghost" size="icon" onClick={onToggle}>
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      <nav className="flex-1 space-y-1 px-2 py-2">
        {visibleItems.map((item) => (
          <div key={item.id}>
            <button
              onClick={() => {
                if (collapsed) {
                  onToggle()
                } else {
                  toggleSection(item.id)
                }
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground",
                collapsed && "justify-center px-2"
              )}
            >
              {item.icon}
              {!collapsed && (
                <>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.children && (
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 transition-transform",
                        !openSections[item.id] && "-rotate-90"
                      )}
                    />
                  )}
                </>
              )}
            </button>

            {!collapsed && item.children && openSections[item.id] && (
              <div className="ml-4 mt-1 space-y-1">
                {item.children
                  .filter((child) => !child.roles || child.roles.includes(user?.role ?? ""))
                  .map((child) => (
                    <button
                      key={child.id}
                      onClick={() => !child.disabled && child.path && navigate(child.path)}
                      disabled={child.disabled}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                        isActive(child.path)
                          ? "bg-primary/10 text-primary-600 font-medium"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        child.disabled && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      {child.icon}
                      <span>{child.label}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      <div className="border-t p-3">
        <div
          className={cn(
            "flex items-center gap-2 text-xs text-muted-foreground",
            collapsed && "justify-center"
          )}
        >
          <div className="h-2 w-2 rounded-full bg-success-500" />
          {!collapsed && <span>API connectée</span>}
        </div>
      </div>
    </aside>
  )
}
