import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/components/ui/use-toast'
import { formatDateTime } from '@/lib/utils'
import { Plus, Calendar } from 'lucide-react'

/**
 * Interface para uma reserva
 */
interface Reserva {
  id: string
  mesa_id: string
  nome_cliente: string
  telefone: string | null
  email: string | null
  data_hora: string
  numero_pessoas: number
  observacoes: string | null
  status: 'confirmada' | 'cancelada' | 'concluida'
  mesa?: { numero: string }
}

/**
 * Interface para uma mesa
 */
interface Mesa {
  id: string
  numero: string
  capacidade: number
}

/**
 * Página de gerenciamento de reservas
 */
export default function Reservas() {
  const { restauranteId } = useAuth()
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [mesas, setMesas] = useState<Mesa[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    mesa_id: '',
    nome_cliente: '',
    telefone: '',
    email: '',
    data_hora: '',
    numero_pessoas: '',
    observacoes: '',
  })
  const { toast } = useToast()

  useEffect(() => {
    if (!restauranteId) return
    loadReservas()
    loadMesas()
  }, [restauranteId])

  /**
   * Carrega as reservas do restaurante
   */
  const loadReservas = async () => {
    if (!restauranteId) return

    try {
      const { data, error } = await supabase
        .from('reservas')
        .select(`
          *,
          mesas(numero)
        `)
        .eq('restaurante_id', restauranteId)
        .order('data_hora', { ascending: true })

      if (error) throw error
      setReservas(data || [])
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar reservas',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Carrega as mesas disponíveis
   */
  const loadMesas = async () => {
    if (!restauranteId) return

    try {
      const { data, error } = await supabase
        .from('mesas')
        .select('id, numero, capacidade')
        .eq('restaurante_id', restauranteId)
        .order('numero')

      if (error) throw error
      setMesas(data || [])
    } catch (error: any) {
      console.error('Erro ao carregar mesas:', error)
    }
  }

  /**
   * Abre o diálogo para criar nova reserva
   */
  const handleNewReserva = () => {
    setFormData({
      mesa_id: '',
      nome_cliente: '',
      telefone: '',
      email: '',
      data_hora: '',
      numero_pessoas: '',
      observacoes: '',
    })
    setDialogOpen(true)
  }

  /**
   * Salva uma nova reserva
   */
  const handleSave = async () => {
    if (!restauranteId) return

    try {
      if (
        !formData.mesa_id ||
        !formData.nome_cliente ||
        !formData.data_hora ||
        !formData.numero_pessoas
      ) {
        toast({
          title: 'Campos obrigatórios',
          description: 'Preencha todos os campos obrigatórios.',
          variant: 'destructive',
        })
        return
      }

      // Verifica se a mesa está disponível
      const mesa = mesas.find((m) => m.id === formData.mesa_id)
      if (mesa && parseInt(formData.numero_pessoas) > mesa.capacidade) {
        toast({
          title: 'Capacidade excedida',
          description: `A mesa ${mesa.numero} suporta apenas ${mesa.capacidade} pessoas.`,
          variant: 'destructive',
        })
        return
      }

      const { error } = await supabase.from('reservas').insert({
        restaurante_id: restauranteId,
        mesa_id: formData.mesa_id,
        nome_cliente: formData.nome_cliente,
        telefone: formData.telefone || null,
        email: formData.email || null,
        data_hora: new Date(formData.data_hora).toISOString(),
        numero_pessoas: parseInt(formData.numero_pessoas),
        observacoes: formData.observacoes || null,
        status: 'confirmada',
      })

      if (error) throw error

      // Atualiza o status da mesa para reservada
      await supabase
        .from('mesas')
        .update({ status: 'reservada' })
        .eq('id', formData.mesa_id)

      toast({
        title: 'Reserva criada!',
        description: 'A reserva foi registrada com sucesso.',
      })

      setDialogOpen(false)
      loadReservas()
      loadMesas()
    } catch (error: any) {
      toast({
        title: 'Erro ao criar reserva',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Atualiza o status de uma reserva
   */
  const handleStatusChange = async (
    reservaId: string,
    mesaId: string,
    newStatus: Reserva['status']
  ) => {
    try {
      const { error } = await supabase
        .from('reservas')
        .update({ status: newStatus })
        .eq('id', reservaId)

      if (error) throw error

      // Se cancelada ou concluída, libera a mesa
      if (newStatus === 'cancelada' || newStatus === 'concluida') {
        await supabase
          .from('mesas')
          .update({ status: 'livre' })
          .eq('id', mesaId)
      }

      toast({
        title: 'Status atualizado!',
        description: 'O status da reserva foi alterado.',
      })

      loadReservas()
      loadMesas()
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
  const getStatusColor = (status: Reserva['status']) => {
    switch (status) {
      case 'confirmada':
        return 'bg-blue-100 text-blue-800'
      case 'cancelada':
        return 'bg-red-100 text-red-800'
      case 'concluida':
        return 'bg-green-100 text-green-800'
    }
  }

  /**
   * Retorna o label do status
   */
  const getStatusLabel = (status: Reserva['status']) => {
    switch (status) {
      case 'confirmada':
        return 'Confirmada'
      case 'cancelada':
        return 'Cancelada'
      case 'concluida':
        return 'Concluída'
    }
  }

  // Filtra reservas futuras e passadas
  const agora = new Date()
  const reservasFuturas = reservas.filter(
    (r) => new Date(r.data_hora) >= agora && r.status === 'confirmada'
  )
  const reservasPassadas = reservas.filter(
    (r) => new Date(r.data_hora) < agora || r.status !== 'confirmada'
  )

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando reservas...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reservas</h1>
          <p className="text-muted-foreground">
            Gerencie as reservas de mesas do restaurante
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewReserva}>
              <Plus className="mr-2 h-4 w-4" />
              Nova Reserva
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nova Reserva</DialogTitle>
              <DialogDescription>
                Registre uma nova reserva de mesa
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="mesa_id">Mesa *</Label>
                  <Select
                    value={formData.mesa_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, mesa_id: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a mesa" />
                    </SelectTrigger>
                    <SelectContent>
                      {mesas.map((mesa) => (
                        <SelectItem key={mesa.id} value={mesa.id}>
                          {mesa.numero} (Capacidade: {mesa.capacidade})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="numero_pessoas">Número de Pessoas *</Label>
                  <Input
                    id="numero_pessoas"
                    type="number"
                    min="1"
                    value={formData.numero_pessoas}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        numero_pessoas: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="nome_cliente">Nome do Cliente *</Label>
                <Input
                  id="nome_cliente"
                  value={formData.nome_cliente}
                  onChange={(e) =>
                    setFormData({ ...formData, nome_cliente: e.target.value })
                  }
                  placeholder="Nome completo"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={formData.telefone}
                    onChange={(e) =>
                      setFormData({ ...formData, telefone: e.target.value })
                    }
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="cliente@email.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="data_hora">Data e Hora *</Label>
                <Input
                  id="data_hora"
                  type="datetime-local"
                  value={formData.data_hora}
                  onChange={(e) =>
                    setFormData({ ...formData, data_hora: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações</Label>
                <Input
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) =>
                    setFormData({ ...formData, observacoes: e.target.value })
                  }
                  placeholder="Observações adicionais..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave}>Salvar Reserva</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Reservas futuras */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Reservas Futuras
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Mesa</TableHead>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Pessoas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reservasFuturas.map((reserva) => (
                <TableRow key={reserva.id}>
                  <TableCell className="font-medium">
                    {reserva.nome_cliente}
                  </TableCell>
                  <TableCell>
                    {reserva.mesa ? reserva.mesa.numero : 'N/A'}
                  </TableCell>
                  <TableCell>
                    {formatDateTime(reserva.data_hora)}
                  </TableCell>
                  <TableCell>{reserva.numero_pessoas}</TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(reserva.status)}`}
                    >
                      {getStatusLabel(reserva.status)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleStatusChange(
                            reserva.id,
                            reserva.mesa_id,
                            'concluida'
                          )
                        }
                      >
                        Concluir
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleStatusChange(
                            reserva.id,
                            reserva.mesa_id,
                            'cancelada'
                          )
                        }
                      >
                        Cancelar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {reservasFuturas.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhuma reserva futura.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reservas passadas */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Reservas</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Mesa</TableHead>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Pessoas</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reservasPassadas.slice(0, 20).map((reserva) => (
                <TableRow key={reserva.id}>
                  <TableCell className="font-medium">
                    {reserva.nome_cliente}
                  </TableCell>
                  <TableCell>
                    {reserva.mesa ? reserva.mesa.numero : 'N/A'}
                  </TableCell>
                  <TableCell>
                    {formatDateTime(reserva.data_hora)}
                  </TableCell>
                  <TableCell>{reserva.numero_pessoas}</TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(reserva.status)}`}
                    >
                      {getStatusLabel(reserva.status)}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {reservasPassadas.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhuma reserva no histórico.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

