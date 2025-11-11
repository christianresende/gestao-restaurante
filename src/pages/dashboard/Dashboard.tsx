import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatDate } from '@/lib/utils'
import { 
  DollarSign, 
  ShoppingCart, 
  Calendar, 
  Table as TableIcon,
  TrendingUp,
  Package
} from 'lucide-react'

/**
 * Interface para as métricas do dashboard
 */
interface DashboardMetrics {
  vendasHoje: number
  pedidosEmAndamento: number
  reservasHoje: number
  mesasOcupadas: number
  vendasMes: number
  produtosBaixoEstoque: number
}

/**
 * Página principal do dashboard com métricas e resumo do dia
 */
export default function Dashboard() {
  const { restauranteId } = useAuth()
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    vendasHoje: 0,
    pedidosEmAndamento: 0,
    reservasHoje: 0,
    mesasOcupadas: 0,
    vendasMes: 0,
    produtosBaixoEstoque: 0,
  })
  const [loading, setLoading] = useState(true)

  /**
   * Carrega as métricas do dashboard
   */
  useEffect(() => {
    if (!restauranteId) return

    const loadMetrics = async () => {
      try {
        const hoje = new Date()
        hoje.setHours(0, 0, 0, 0)
        const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1)

        // Vendas de hoje
        const { data: vendasHojeData } = await supabase
          .from('pedidos')
          .select('valor_total')
          .eq('restaurante_id', restauranteId)
          .eq('status', 'entregue')
          .gte('created_at', hoje.toISOString())

        const vendasHoje = vendasHojeData?.reduce(
          (sum, p) => sum + Number(p.valor_total),
          0
        ) || 0

        // Pedidos em andamento
        const { count: pedidosEmAndamento } = await supabase
          .from('pedidos')
          .select('*', { count: 'exact', head: true })
          .eq('restaurante_id', restauranteId)
          .in('status', ['em_preparo', 'pronto'])

        // Reservas de hoje
        const { count: reservasHoje } = await supabase
          .from('reservas')
          .select('*', { count: 'exact', head: true })
          .eq('restaurante_id', restauranteId)
          .eq('status', 'confirmada')
          .gte('data_hora', hoje.toISOString())
          .lt('data_hora', new Date(hoje.getTime() + 24 * 60 * 60 * 1000).toISOString())

        // Mesas ocupadas
        const { count: mesasOcupadas } = await supabase
          .from('mesas')
          .select('*', { count: 'exact', head: true })
          .eq('restaurante_id', restauranteId)
          .in('status', ['ocupada', 'reservada'])

        // Vendas do mês
        const { data: vendasMesData } = await supabase
          .from('pedidos')
          .select('valor_total')
          .eq('restaurante_id', restauranteId)
          .eq('status', 'entregue')
          .gte('created_at', inicioMes.toISOString())

        const vendasMes = vendasMesData?.reduce(
          (sum, p) => sum + Number(p.valor_total),
          0
        ) || 0

        // Produtos com baixo estoque
        const { count: produtosBaixoEstoque } = await supabase
          .from('estoque')
          .select('*', { count: 'exact', head: true })
          .eq('restaurante_id', restauranteId)
          .lte('quantidade', supabase.raw('estoque_minimo'))

        setMetrics({
          vendasHoje,
          pedidosEmAndamento: pedidosEmAndamento || 0,
          reservasHoje: reservasHoje || 0,
          mesasOcupadas: mesasOcupadas || 0,
          vendasMes,
          produtosBaixoEstoque: produtosBaixoEstoque || 0,
        })
      } catch (error) {
        console.error('Erro ao carregar métricas:', error)
      } finally {
        setLoading(false)
      }
    }

    loadMetrics()

    // Atualiza métricas a cada 30 segundos
    const interval = setInterval(loadMetrics, 30000)
    return () => clearInterval(interval)
  }, [restauranteId])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando métricas...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral do restaurante - {formatDate(new Date())}
        </p>
      </div>

      {/* Cards de métricas principais */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Vendas Hoje
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(metrics.vendasHoje)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total de vendas do dia
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pedidos em Andamento
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.pedidosEmAndamento}
            </div>
            <p className="text-xs text-muted-foreground">
              Em preparo ou prontos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Reservas Hoje
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.reservasHoje}
            </div>
            <p className="text-xs text-muted-foreground">
              Reservas confirmadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Mesas Ocupadas
            </CardTitle>
            <TableIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.mesasOcupadas}
            </div>
            <p className="text-xs text-muted-foreground">
              Ocupadas ou reservadas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cards secundários */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Vendas do Mês
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(metrics.vendasMes)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total acumulado do mês atual
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Alerta de Estoque
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.produtosBaixoEstoque}
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.produtosBaixoEstoque === 0
                ? 'Estoque em dia'
                : 'Produtos abaixo do mínimo'}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

