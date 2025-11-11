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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/components/ui/use-toast'
import { Plus, Edit, AlertTriangle } from 'lucide-react'

/**
 * Interface para um item de estoque
 */
interface ItemEstoque {
  id: string
  nome: string
  quantidade: number
  unidade_medida: string
  estoque_minimo: number
}

/**
 * Página de gerenciamento de estoque
 */
export default function Estoque() {
  const { restauranteId } = useAuth()
  const [itens, setItens] = useState<ItemEstoque[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ItemEstoque | null>(null)
  const [formData, setFormData] = useState({
    nome: '',
    quantidade: '',
    unidade_medida: 'unidade',
    estoque_minimo: '',
  })
  const { toast } = useToast()

  useEffect(() => {
    if (!restauranteId) return
    loadEstoque()
  }, [restauranteId])

  /**
   * Carrega os itens do estoque
   */
  const loadEstoque = async () => {
    if (!restauranteId) return

    try {
      const { data, error } = await supabase
        .from('estoque')
        .select('*')
        .eq('restaurante_id', restauranteId)
        .order('nome')

      if (error) throw error
      setItens(data || [])
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar estoque',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Verifica se um item está com baixo estoque
   */
  const isBaixoEstoque = (item: ItemEstoque) => {
    return item.quantidade <= item.estoque_minimo
  }

  /**
   * Abre o diálogo para criar novo item
   */
  const handleNewItem = () => {
    setEditingItem(null)
    setFormData({
      nome: '',
      quantidade: '',
      unidade_medida: 'unidade',
      estoque_minimo: '',
    })
    setDialogOpen(true)
  }

  /**
   * Abre o diálogo para editar item
   */
  const handleEditItem = (item: ItemEstoque) => {
    setEditingItem(item)
    setFormData({
      nome: item.nome,
      quantidade: item.quantidade.toString(),
      unidade_medida: item.unidade_medida,
      estoque_minimo: item.estoque_minimo.toString(),
    })
    setDialogOpen(true)
  }

  /**
   * Salva ou atualiza um item de estoque
   */
  const handleSave = async () => {
    if (!restauranteId) return

    try {
      if (!formData.nome || !formData.quantidade || !formData.estoque_minimo) {
        toast({
          title: 'Campos obrigatórios',
          description: 'Preencha todos os campos.',
          variant: 'destructive',
        })
        return
      }

      const data: any = {
        restaurante_id: restauranteId,
        nome: formData.nome,
        quantidade: parseFloat(formData.quantidade),
        unidade_medida: formData.unidade_medida,
        estoque_minimo: parseFloat(formData.estoque_minimo),
      }

      if (editingItem) {
        const { error } = await supabase
          .from('estoque')
          .update(data)
          .eq('id', editingItem.id)

        if (error) throw error

        toast({
          title: 'Item atualizado!',
          description: 'O item do estoque foi atualizado com sucesso.',
        })
      } else {
        const { error } = await supabase.from('estoque').insert(data)

        if (error) throw error

        toast({
          title: 'Item criado!',
          description: 'O novo item foi adicionado ao estoque.',
        })
      }

      setDialogOpen(false)
      loadEstoque()
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar item',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const unidadesMedida = [
    'unidade',
    'kg',
    'g',
    'litro',
    'ml',
    'caixa',
    'pacote',
    'dúzia',
  ]

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando estoque...</p>
        </div>
      </div>
    )
  }

  const itensBaixoEstoque = itens.filter(isBaixoEstoque)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Estoque</h1>
          <p className="text-muted-foreground">
            Gerencie o estoque de ingredientes e produtos
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewItem}>
              <Plus className="mr-2 h-4 w-4" />
              Novo Item
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingItem ? 'Editar Item' : 'Novo Item'}
              </DialogTitle>
              <DialogDescription>
                {editingItem
                  ? 'Atualize as informações do item'
                  : 'Adicione um novo item ao estoque'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome do Produto *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) =>
                    setFormData({ ...formData, nome: e.target.value })
                  }
                  placeholder="Ex: Carne Moída"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantidade">Quantidade Atual *</Label>
                  <Input
                    id="quantidade"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.quantidade}
                    onChange={(e) =>
                      setFormData({ ...formData, quantidade: e.target.value })
                    }
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unidade_medida">Unidade de Medida</Label>
                  <select
                    id="unidade_medida"
                    value={formData.unidade_medida}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        unidade_medida: e.target.value,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {unidadesMedida.map((unidade) => (
                      <option key={unidade} value={unidade}>
                        {unidade}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="estoque_minimo">Estoque Mínimo *</Label>
                <Input
                  id="estoque_minimo"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.estoque_minimo}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      estoque_minimo: e.target.value,
                    })
                  }
                  placeholder="Quantidade mínima"
                />
                <p className="text-xs text-muted-foreground">
                  Alerta será exibido quando a quantidade atingir este valor
                </p>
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

      {/* Alerta de baixo estoque */}
      {itensBaixoEstoque.length > 0 && (
        <Card className="border-yellow-500 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="h-5 w-5" />
              Alerta de Baixo Estoque
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-yellow-700">
              {itensBaixoEstoque.length} produto(s) com estoque abaixo do
              mínimo:
            </p>
            <ul className="mt-2 list-disc pl-5 text-sm text-yellow-700">
              {itensBaixoEstoque.map((item) => (
                <li key={item.id}>
                  {item.nome} - {item.quantidade} {item.unidade_medida} (mínimo:{' '}
                  {item.estoque_minimo} {item.unidade_medida})
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Tabela de estoque */}
      <Card>
        <CardHeader>
          <CardTitle>Itens do Estoque</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Unidade</TableHead>
                <TableHead>Estoque Mínimo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.map((item) => {
                const baixoEstoque = isBaixoEstoque(item)
                return (
                  <TableRow
                    key={item.id}
                    className={baixoEstoque ? 'bg-yellow-50' : ''}
                  >
                    <TableCell className="font-medium">
                      {item.nome}
                    </TableCell>
                    <TableCell>{item.quantidade}</TableCell>
                    <TableCell>{item.unidade_medida}</TableCell>
                    <TableCell>{item.estoque_minimo}</TableCell>
                    <TableCell>
                      {baixoEstoque ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-800">
                          <AlertTriangle className="h-3 w-3" />
                          Baixo Estoque
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                          Normal
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditItem(item)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {itens.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhum item no estoque. Clique em "Novo Item" para começar.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

