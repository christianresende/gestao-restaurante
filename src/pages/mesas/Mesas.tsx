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
import { useToast } from '@/components/ui/use-toast'
import { Plus, Edit, CheckCircle, XCircle, Clock } from 'lucide-react'

/**
 * Interface para uma mesa
 */
interface Mesa {
  id: string
  numero: string
  capacidade: number
  status: 'livre' | 'ocupada' | 'reservada'
}

/**
 * Página de gerenciamento de mesas
 */
export default function Mesas() {
  const { restauranteId } = useAuth()
  const [mesas, setMesas] = useState<Mesa[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingMesa, setEditingMesa] = useState<Mesa | null>(null)
  const [formData, setFormData] = useState({
    numero: '',
    capacidade: '',
    status: 'livre' as Mesa['status'],
  })
  const { toast } = useToast()

  /**
   * Carrega as mesas do restaurante
   */
  useEffect(() => {
    if (!restauranteId) return

    loadMesas()
  }, [restauranteId])

  const loadMesas = async () => {
    if (!restauranteId) return

    try {
      const { data, error } = await supabase
        .from('mesas')
        .select('*')
        .eq('restaurante_id', restauranteId)
        .order('numero')

      if (error) throw error
      setMesas(data || [])
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar mesas',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Abre o diálogo para criar nova mesa
   */
  const handleNewMesa = () => {
    setEditingMesa(null)
    setFormData({ numero: '', capacidade: '', status: 'livre' })
    setDialogOpen(true)
  }

  /**
   * Abre o diálogo para editar mesa
   */
  const handleEditMesa = (mesa: Mesa) => {
    setEditingMesa(mesa)
    setFormData({
      numero: mesa.numero,
      capacidade: mesa.capacidade.toString(),
      status: mesa.status,
    })
    setDialogOpen(true)
  }

  /**
   * Salva ou atualiza uma mesa
   */
  const handleSave = async () => {
    if (!restauranteId) return

    try {
      if (!formData.numero || !formData.capacidade) {
        toast({
          title: 'Campos obrigatórios',
          description: 'Preencha todos os campos.',
          variant: 'destructive',
        })
        return
      }

      if (editingMesa) {
        // Atualizar mesa existente
        const { error } = await supabase
          .from('mesas')
          .update({
            numero: formData.numero,
            capacidade: parseInt(formData.capacidade),
            status: formData.status,
          })
          .eq('id', editingMesa.id)

        if (error) throw error

        toast({
          title: 'Mesa atualizada!',
          description: 'A mesa foi atualizada com sucesso.',
        })
      } else {
        // Criar nova mesa
        const { error } = await supabase.from('mesas').insert({
          restaurante_id: restauranteId,
          numero: formData.numero,
          capacidade: parseInt(formData.capacidade),
          status: formData.status,
        })

        if (error) throw error

        toast({
          title: 'Mesa criada!',
          description: 'A nova mesa foi criada com sucesso.',
        })
      }

      setDialogOpen(false)
      loadMesas()
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar mesa',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Atualiza o status de uma mesa rapidamente
   */
  const handleQuickStatusChange = async (mesaId: string, newStatus: Mesa['status']) => {
    try {
      const { error } = await supabase
        .from('mesas')
        .update({ status: newStatus })
        .eq('id', mesaId)

      if (error) throw error

      toast({
        title: 'Status atualizado!',
        description: 'O status da mesa foi alterado.',
      })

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
   * Retorna a cor e ícone baseado no status
   */
  const getStatusInfo = (status: Mesa['status']) => {
    switch (status) {
      case 'livre':
        return {
          color: 'bg-green-100 text-green-800',
          icon: CheckCircle,
          label: 'Livre',
        }
      case 'ocupada':
        return {
          color: 'bg-red-100 text-red-800',
          icon: XCircle,
          label: 'Ocupada',
        }
      case 'reservada':
        return {
          color: 'bg-yellow-100 text-yellow-800',
          icon: Clock,
          label: 'Reservada',
        }
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando mesas...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Mesas</h1>
          <p className="text-muted-foreground">
            Gerencie as mesas do restaurante
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewMesa}>
              <Plus className="mr-2 h-4 w-4" />
              Nova Mesa
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingMesa ? 'Editar Mesa' : 'Nova Mesa'}
              </DialogTitle>
              <DialogDescription>
                {editingMesa
                  ? 'Atualize as informações da mesa'
                  : 'Adicione uma nova mesa ao restaurante'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="numero">Número/Identificação</Label>
                <Input
                  id="numero"
                  value={formData.numero}
                  onChange={(e) =>
                    setFormData({ ...formData, numero: e.target.value })
                  }
                  placeholder="Ex: Mesa 1, Mesa VIP, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacidade">Capacidade</Label>
                <Input
                  id="capacidade"
                  type="number"
                  min="1"
                  value={formData.capacidade}
                  onChange={(e) =>
                    setFormData({ ...formData, capacidade: e.target.value })
                  }
                  placeholder="Número de pessoas"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) =>
                    setFormData({ ...formData, status: value as Mesa['status'] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="livre">Livre</SelectItem>
                    <SelectItem value="ocupada">Ocupada</SelectItem>
                    <SelectItem value="reservada">Reservada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Grid de mesas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {mesas.map((mesa) => {
          const statusInfo = getStatusInfo(mesa.status)
          const StatusIcon = statusInfo.icon

          return (
            <Card key={mesa.id} className="relative">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">{mesa.numero}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEditMesa(mesa)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Capacidade
                    </p>
                    <p className="text-lg font-semibold">
                      {mesa.capacidade} pessoas
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Status
                    </p>
                    <div
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${statusInfo.color}`}
                    >
                      <StatusIcon className="h-4 w-4" />
                      {statusInfo.label}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        handleQuickStatusChange(mesa.id, 'livre')
                      }
                      disabled={mesa.status === 'livre'}
                    >
                      Liberar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        handleQuickStatusChange(mesa.id, 'ocupada')
                      }
                      disabled={mesa.status === 'ocupada'}
                    >
                      Ocupar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        handleQuickStatusChange(mesa.id, 'reservada')
                      }
                      disabled={mesa.status === 'reservada'}
                    >
                      Reservar
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {mesas.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              Nenhuma mesa cadastrada. Clique em "Nova Mesa" para começar.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

