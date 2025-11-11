import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import {
  LayoutDashboard,
  Table,
  ShoppingCart,
  UtensilsCrossed,
  Package,
  Calendar,
  FileText,
  Users,
  Settings,
  LogOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Layout principal do dashboard com sidebar de navegação
 */
export default function DashboardLayout() {
  const { signOut } = useAuth()
  const location = useLocation()

  /**
   * Itens do menu de navegação
   */
  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/mesas', label: 'Mesas', icon: Table },
    { path: '/pedidos', label: 'Pedidos', icon: ShoppingCart },
    { path: '/cardapio', label: 'Cardápio', icon: UtensilsCrossed },
    { path: '/estoque', label: 'Estoque', icon: Package },
    { path: '/reservas', label: 'Reservas', icon: Calendar },
    { path: '/relatorios', label: 'Relatórios', icon: FileText },
    { path: '/funcionarios', label: 'Funcionários', icon: Users },
    { path: '/configuracoes', label: 'Configurações', icon: Settings },
  ]

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card">
        <div className="flex h-full flex-col">
          {/* Logo/Header */}
          <div className="border-b p-6">
            <h1 className="text-xl font-bold text-primary">Gestão Restaurante</h1>
          </div>

          {/* Menu de navegação */}
          <nav className="flex-1 space-y-1 p-4">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Footer com logout */}
          <div className="border-t p-4">
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={signOut}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

