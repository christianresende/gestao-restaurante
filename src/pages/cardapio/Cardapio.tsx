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
import { formatCurrency } from '@/lib/utils'
import { Plus, Edit, Trash2, Image as ImageIcon } from 'lucide-react'

/**
 * Interface para um item do cardápio
 */
interface ItemCardapio {
  id: string
  nome: string
  descricao: string | null
  preco: number
  categoria: string
  imagem_url: string | null
  ativo: boolean
}

/**
 * Página de gerenciamento do cardápio
 */
export default function Cardapio() {
  const { restauranteId } = useAuth()
  const [itens, setItens] = useState<ItemCardapio[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ItemCardapio | null>(null)
  const [categoriaFilter, setCategoriaFilter] = useState<string>('todas')
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    preco: '',
    categoria: '',
    ativo: true,
  })
  const [uploading, setUploading] = useState(false)
  const { toast } = useToast()

  const categorias = [
    'Entradas',
    'Pratos Principais',
    'Sobremesas',
    'Bebidas',
    'Acompanhamentos',
    'Saladas',
  ]

  useEffect(() => {
    if (!restauranteId) return
    loadCardapio()
  }, [restauranteId, categoriaFilter])

  /**
   * Carrega os itens do cardápio
   */
  const loadCardapio = async () => {
    if (!restauranteId) return

    try {
      let query = supabase
        .from('cardapio')
        .select('*')
        .eq('restaurante_id', restauranteId)
        .order('categoria')
        .order('nome')

      if (categoriaFilter !== 'todas') {
        query = query.eq('categoria', categoriaFilter)
      }

      const { data, error } = await query

      if (error) throw error
      setItens(data || [])
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar cardápio',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Abre o diálogo para criar novo item
   */
  const handleNewItem = () => {
    setEditingItem(null)
    setFormData({
      nome: '',
      descricao: '',
      preco: '',
      categoria: '',
      ativo: true,
    })
    setDialogOpen(true)
  }

  /**
   * Abre o diálogo para editar item
   */
  const handleEditItem = (item: ItemCardapio) => {
    setEditingItem(item)
    setFormData({
      nome: item.nome,
      descricao: item.descricao || '',
      preco: item.preco.toString(),
      categoria: item.categoria,
      ativo: item.ativo,
    })
    setDialogOpen(true)
  }

  /**
   * Faz upload da imagem para o Supabase Storage
   */
  const handleImageUpload = async (file: File): Promise<string | null> => {
    if (!restauranteId) return null

    try {
      setUploading(true)
      const fileExt = file.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `${restauranteId}/cardapio/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('cardapio-images')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from('cardapio-images').getPublicUrl(filePath)

      return publicUrl
    } catch (error: any) {
      toast({
        title: 'Erro ao fazer upload',
        description: error.message,
        variant: 'destructive',
      })
      return null
    } finally {
      setUploading(false)
    }
  }

  /**
   * Salva ou atualiza um item do cardápio
   */
  const handleSave = async () => {
    if (!restauranteId) return

    try {
      if (!formData.nome || !formData.preco || !formData.categoria) {
        toast({
          title: 'Campos obrigatórios',
          description: 'Preencha todos os campos obrigatórios.',
          variant: 'destructive',
        })
        return
      }

      const data: any = {
        restaurante_id: restauranteId,
        nome: formData.nome,
        descricao: formData.descricao || null,
        preco: parseFloat(formData.preco),
        categoria: formData.categoria,
        ativo: formData.ativo,
      }

      if (editingItem) {
        const { error } = await supabase
          .from('cardapio')
          .update(data)
          .eq('id', editingItem.id)

        if (error) throw error

        toast({
          title: 'Item atualizado!',
          description: 'O item do cardápio foi atualizado com sucesso.',
        })
      } else {
        const { error } = await supabase.from('cardapio').insert(data)

        if (error) throw error

        toast({
          title: 'Item criado!',
          description: 'O novo item foi adicionado ao cardápio.',
        })
      }

      setDialogOpen(false)
      loadCardapio()
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar item',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Deleta um item do cardápio
   */
  const handleDelete = async (itemId: string) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return

    try {
      const { error } = await supabase
        .from('cardapio')
        .delete()
        .eq('id', itemId)

      if (error) throw error

      toast({
        title: 'Item excluído!',
        description: 'O item foi removido do cardápio.',
      })

      loadCardapio()
    } catch (error: any) {
      toast({
        title: 'Erro ao excluir item',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Alterna o status ativo/inativo de um item
   */
  const handleToggleAtivo = async (item: ItemCardapio) => {
    try {
      const { error } = await supabase
        .from('cardapio')
        .update({ ativo: !item.ativo })
        .eq('id', item.id)

      if (error) throw error

      toast({
        title: item.ativo ? 'Item desativado' : 'Item ativado',
        description: `O item foi ${item.ativo ? 'desativado' : 'ativado'}.`,
      })

      loadCardapio()
    } catch (error: any) {
      toast({
        title: 'Erro ao alterar status',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  // Agrupa itens por categoria
  const itensPorCategoria = itens.reduce((acc, item) => {
    if (!acc[item.categoria]) {
      acc[item.categoria] = []
    }
    acc[item.categoria].push(item)
    return acc
  }, {} as Record<string, ItemCardapio[]>)

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando cardápio...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Cardápio</h1>
          <p className="text-muted-foreground">
            Gerencie os itens do cardápio digital
          </p>
        </div>
        <div className="flex gap-4">
          <Select value={categoriaFilter} onValueChange={setCategoriaFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filtrar por categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as categorias</SelectItem>
              {categorias.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleNewItem}>
                <Plus className="mr-2 h-4 w-4" />
                Novo Item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingItem ? 'Editar Item' : 'Novo Item'}
                </DialogTitle>
                <DialogDescription>
                  {editingItem
                    ? 'Atualize as informações do item'
                    : 'Adicione um novo item ao cardápio'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome *</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) =>
                      setFormData({ ...formData, nome: e.target.value })
                    }
                    placeholder="Ex: Hambúrguer Artesanal"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Input
                    id="descricao"
                    value={formData.descricao}
                    onChange={(e) =>
                      setFormData({ ...formData, descricao: e.target.value })
                    }
                    placeholder="Descrição do prato..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="preco">Preço (R$) *</Label>
                    <Input
                      id="preco"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.preco}
                      onChange={(e) =>
                        setFormData({ ...formData, preco: e.target.value })
                      }
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="categoria">Categoria *</Label>
                    <Select
                      value={formData.categoria}
                      onValueChange={(value) =>
                        setFormData({ ...formData, categoria: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorias.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="ativo"
                    checked={formData.ativo}
                    onChange={(e) =>
                      setFormData({ ...formData, ativo: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor="ativo" className="cursor-pointer">
                    Item ativo no cardápio
                  </Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleSave} disabled={uploading}>
                  {uploading ? 'Salvando...' : 'Salvar'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Lista de itens por categoria */}
      <div className="space-y-6">
        {Object.entries(itensPorCategoria).map(([categoria, itensCategoria]) => (
          <Card key={categoria}>
            <CardHeader>
              <CardTitle>{categoria}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {itensCategoria.map((item) => (
                  <Card key={item.id} className={!item.ativo ? 'opacity-60' : ''}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{item.nome}</CardTitle>
                          {item.descricao && (
                            <p className="mt-1 text-sm text-muted-foreground">
                              {item.descricao}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditItem(item)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold">
                          {formatCurrency(item.preco)}
                        </span>
                        <Button
                          variant={item.ativo ? 'outline' : 'default'}
                          size="sm"
                          onClick={() => handleToggleAtivo(item)}
                        >
                          {item.ativo ? 'Ativo' : 'Inativo'}
                        </Button>
                      </div>
                      {item.imagem_url && (
                        <div className="mt-4">
                          <img
                            src={item.imagem_url}
                            alt={item.nome}
                            className="h-32 w-full rounded-lg object-cover"
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {itens.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              Nenhum item no cardápio. Clique em "Novo Item" para começar.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

