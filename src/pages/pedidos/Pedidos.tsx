import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { Plus, Eye } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

/**
 * Interface para um pedido
 */
interface Pedido {
  id: string
  mesa_id: string | null
  usuario_id: string
  status: 'em_preparo' | 'pronto' | 'entregue' | 'cancelado'
  valor_total: number
  observacoes: string | null
  created_at: string
  mesa?: { numero: string }
  itens?: PedidoItem[]
}

interface PedidoItem {
  id: string
  item_cardapio_id: string
  quantidade: number
  preco_unitario: number
  subtotal: number
  item_cardapio?: { nome: string }
}

/**
 * Página de gerenciamento de pedidos
 */
export default function Pedidos() {
  const { restauranteId } = useAuth()
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('todos')
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (!restauranteId) return
    loadPedidos()
  }, [restauranteId, statusFilter])

  /**
   * Carrega os pedidos do restaurante
   */
  const loadPedidos = async () => {
    if (!restauranteId) return

    try {
      let query = supabase
        .from('pedidos')
        .select(`
          *,
          mesas(numero)
        `)
        .eq('restaurante_id', restauranteId)
        .order('created_at', { ascending: false })

      if (statusFilter !== 'todos') {
        query = query.eq('status', statusFilter)
      }

      const { data, error } = await query

      if (error) throw error

      // Carrega os itens de cada pedido
      const pedidosComItens = await Promise.all(
        (data || []).map(async (pedido) => {
          const { data: itens } = await supabase
            .from('pedido_itens')
            .select(`
              *,
              cardapio(nome)
            `)
            .eq('pedido_id', pedido.id)

          return { ...pedido, itens: itens || [] }
        })
      )

      setPedidos(pedidosComItens)
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar pedidos',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Atualiza o status de um pedido
   */
  const handleStatusChange = async (pedidoId: string, newStatus: Pedido['status']) => {
    try {
      const { error } = await supabase
        .from('pedidos')
        .update({ status: newStatus })
        .eq('id', pedidoId)

      if (error) throw error

      toast({
        title: 'Status atualizado!',
        description: 'O status do pedido foi alterado.',
      })

      loadPedidos()
    } catch (error: any) {
      toast({
        title: 'Erro ao atualizar status',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Retorna a cor baseada no status
   */
  const getStatusColor = (status: Pedido['status']) => {
    switch (status) {
      case 'em_preparo':
        return 'bg-yellow-100 text-yellow-800'
      case 'pronto':
        return 'bg-blue-100 text-blue-800'
      case 'entregue':
        return 'bg-green-100 text-green-800'
      case 'cancelado':
        return 'bg-red-100 text-red-800'
    }
  }

  /**
   * Retorna o label do status
   */
  const getStatusLabel = (status: Pedido['status']) => {
    switch (status) {
      case 'em_preparo':
        return 'Em Preparo'
      case 'pronto':
        return 'Pronto'
      case 'entregue':
        return 'Entregue'
      case 'cancelado':
        return 'Cancelado'
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando pedidos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pedidos</h1>
          <p className="text-muted-foreground">
            Gerencie os pedidos do restaurante
          </p>
        </div>
        <div className="flex gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filtrar por status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="em_preparo">Em Preparo</SelectItem>
              <SelectItem value="pronto">Pronto</SelectItem>
              <SelectItem value="entregue">Entregue</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Novo Pedido
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de Pedidos</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Mesa</TableHead>
                <TableHead>Valor Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pedidos.map((pedido) => (
                <TableRow key={pedido.id}>
                  <TableCell className="font-mono text-xs">
                    {pedido.id.slice(0, 8)}...
                  </TableCell>
                  <TableCell>
                    {pedido.mesa ? pedido.mesa.numero : 'Sem mesa'}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(pedido.valor_total)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(pedido.status)}`}
                    >
                      {getStatusLabel(pedido.status)}
                    </span>
                  </TableCell>
                  <TableCell>
                    {formatDateTime(pedido.created_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedPedido(pedido)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Detalhes do Pedido</DialogTitle>
                            <DialogDescription>
                              Informações completas do pedido
                            </DialogDescription>
                          </DialogHeader>
                          {selectedPedido && (
                            <div className="space-y-4">
                              <div>
                                <p className="text-sm text-muted-foreground">
                                  Mesa
                                </p>
                                <p className="font-semibold">
                                  {selectedPedido.mesa
                                    ? selectedPedido.mesa.numero
                                    : 'Sem mesa'}
                                </p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">
                                  Itens
                                </p>
                                <div className="mt-2 space-y-2">
                                  {selectedPedido.itens?.map((item) => (
                                    <div
                                      key={item.id}
                                      className="flex justify-between rounded-lg border p-2"
                                    >
                                      <span>
                                        {item.item_cardapio?.nome || 'Item'} x
                                        {item.quantidade}
                                      </span>
                                      <span className="font-semibold">
                                        {formatCurrency(item.subtotal)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">
                                  Valor Total
                                </p>
                                <p className="text-2xl font-bold">
                                  {formatCurrency(selectedPedido.valor_total)}
                                </p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground mb-2">
                                  Alterar Status
                                </p>
                                <div className="flex gap-2">
                                  {(['em_preparo', 'pronto', 'entregue', 'cancelado'] as const).map(
                                    (status) => (
                                      <Button
                                        key={status}
                                        variant={
                                          selectedPedido.status === status
                                            ? 'default'
                                            : 'outline'
                                        }
                                        size="sm"
                                        onClick={() =>
                                          handleStatusChange(
                                            selectedPedido.id,
                                            status
                                          )
                                        }
                                      >
                                        {getStatusLabel(status)}
                                      </Button>
                                    )
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {pedidos.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhum pedido encontrado.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

