import { Outlet, NavLink } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Building2, 
  MapPin, 
  Bell,
  Activity
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/hospitals', label: 'Hospitals', icon: Building2 },
  { path: '/hotspots', label: 'Hotspots', icon: MapPin },
  { path: '/alerts', label: 'Alerts', icon: Bell },
]

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-60 bg-card border-r border-border">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex h-14 items-center gap-2 border-b border-border px-6">
            <Activity className="h-4 w-4 text-foreground" />
            <span className="text-base font-medium">Fever Oracle</span>
            <span className="text-xs text-faint">Admin</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-60">
        <div className="px-6 py-8 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
