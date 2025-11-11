import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Toaster } from './components/ui/toaster'

// Páginas de autenticação
import Login from './pages/auth/Login'
import SignUp from './pages/auth/SignUp'
import ResetPassword from './pages/auth/ResetPassword'

// Layout principal
import DashboardLayout from './components/layout/DashboardLayout'

// Páginas do dashboard
import Dashboard from './pages/dashboard/Dashboard'
import Mesas from './pages/mesas/Mesas'
import Pedidos from './pages/pedidos/Pedidos'
import Cardapio from './pages/cardapio/Cardapio'
import Estoque from './pages/estoque/Estoque'
import Reservas from './pages/reservas/Reservas'
import Relatorios from './pages/relatorios/Relatorios'
import Funcionarios from './pages/funcionarios/Funcionarios'
import Configuracoes from './pages/configuracoes/Configuracoes'

/**
 * Componente que protege rotas autenticadas
 */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

/**
 * Componente que redireciona usuários autenticados
 */
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

/**
 * Componente principal da aplicação
 */
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rotas públicas */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/cadastro"
            element={
              <PublicRoute>
                <SignUp />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            }
          />

          {/* Rotas protegidas */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="mesas" element={<Mesas />} />
            <Route path="pedidos" element={<Pedidos />} />
            <Route path="cardapio" element={<Cardapio />} />
            <Route path="estoque" element={<Estoque />} />
            <Route path="reservas" element={<Reservas />} />
            <Route path="relatorios" element={<Relatorios />} />
            <Route path="funcionarios" element={<Funcionarios />} />
            <Route path="configuracoes" element={<Configuracoes />} />
          </Route>

          {/* Rota padrão */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App

