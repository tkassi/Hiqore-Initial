import { Building2 } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuthStore } from "@/stores/auth.store"
import { cn } from "@/lib/utils"

interface TenantSwitcherProps {
  className?: string
}

export function TenantSwitcher({ className }: TenantSwitcherProps) {
  const { tenantId } = useAuthStore()

  const tenants = [
    { id: "default", name: "HiQoRe MVP" },
  ]

  const currentTenant = tenants.find((t) => t.id === tenantId) ?? tenants[0]

  const handleTenantChange = (newTenantId: string) => {
    if (newTenantId === "default") {
      window.location.href = "/dashboard"
    }
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-md border border-border px-3 py-2",
        className
      )}
    >
      <Building2 className="h-4 w-4 text-muted-foreground" />
      <Select value={currentTenant.id} onValueChange={handleTenantChange}>
        <SelectTrigger className="w-auto border-0 bg-transparent">
          <SelectValue defaultValue={currentTenant.id} />
        </SelectTrigger>
        <SelectContent>
          {tenants.map((tenant) => (
            <SelectItem key={tenant.id} value={tenant.id}>
              {tenant.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
