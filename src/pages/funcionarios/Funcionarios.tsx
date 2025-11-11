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
import { Plus, Edit, Trash2, Shield, User, ChefHat } from 'lucide-react'

/**
 * Interface para um funcionário
 */
interface Funcionario {
  id: string
  email: string
  nome: string
  cargo: 'admin' | 'garcom' | 'cozinha'
  ativo: boolean
}

/**
 * Página de gerenciamento de funcionários
 */
export default function Funcionarios() {
  const { restauranteId, user } = useAuth()
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingFuncionario, setEditingFuncionario] =
    useState<Funcionario | null>(null)
  const [formData, setFormData] = useState({
    email: '',
    nome: '',
    cargo: 'garcom' as Funcionario['cargo'],
    ativo: true,
  })
  const { toast } = useToast()

  useEffect(() => {
    if (!restauranteId) return
    loadFuncionarios()
  }, [restauranteId])

  /**
   * Carrega os funcionários do restaurante
   */
  const loadFuncionarios = async () => {
    if (!restauranteId) return

    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('restaurante_id', restauranteId)
        .order('nome')

      if (error) throw error
      setFuncionarios(data || [])
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar funcionários',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Retorna o ícone baseado no cargo
   */
  const getCargoIcon = (cargo: Funcionario['cargo']) => {
    switch (cargo) {
      case 'admin':
        return Shield
      case 'garcom':
        return User
      case 'cozinha':
        return ChefHat
    }
  }

  /**
   * Retorna a cor baseada no cargo
   */
  const getCargoColor = (cargo: Funcionario['cargo']) => {
    switch (cargo) {
      case 'admin':
        return 'bg-purple-100 text-purple-800'
      case 'garcom':
        return 'bg-blue-100 text-blue-800'
      case 'cozinha':
        return 'bg-orange-100 text-orange-800'
    }
  }

  /**
   * Retorna o label do cargo
   */
  const getCargoLabel = (cargo: Funcionario['cargo']) => {
    switch (cargo) {
      case 'admin':
        return 'Administrador'
      case 'garcom':
        return 'Garçom'
      case 'cozinha':
        return 'Cozinha'
    }
  }

  /**
   * Abre o diálogo para criar novo funcionário
   */
  const handleNewFuncionario = () => {
    setEditingFuncionario(null)
    setFormData({
      email: '',
      nome: '',
      cargo: 'garcom',
      ativo: true,
    })
    setDialogOpen(true)
  }

  /**
   * Abre o diálogo para editar funcionário
   */
  const handleEditFuncionario = (funcionario: Funcionario) => {
    setEditingFuncionario(funcionario)
    setFormData({
      email: funcionario.email,
      nome: funcionario.nome,
      cargo: funcionario.cargo,
      ativo: funcionario.ativo,
    })
    setDialogOpen(true)
  }

  /**
   * Salva ou atualiza um funcionário
   */
  const handleSave = async () => {
    if (!restauranteId) return

    try {
      if (!formData.email || !formData.nome) {
        toast({
          title: 'Campos obrigatórios',
          description: 'Preencha todos os campos.',
          variant: 'destructive',
        })
        return
      }

      if (editingFuncionario) {
        // Atualizar funcionário existente
        const { error } = await supabase
          .from('usuarios')
          .update({
            nome: formData.nome,
            cargo: formData.cargo,
            ativo: formData.ativo,
          })
          .eq('id', editingFuncionario.id)

        if (error) throw error

        toast({
          title: 'Funcionário atualizado!',
          description: 'As informações foram atualizadas com sucesso.',
        })
      } else {
        // Criar novo funcionário
        // Nota: Em produção, você precisaria criar o usuário no auth primeiro
        // e depois associar na tabela usuarios
        toast({
          title: 'Atenção',
          description:
            'Para criar um novo funcionário, é necessário criar a conta no sistema de autenticação primeiro.',
          variant: 'destructive',
        })
        return
      }

      setDialogOpen(false)
      loadFuncionarios()
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar funcionário',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Alterna o status ativo/inativo
   */
  const handleToggleAtivo = async (funcionario: Funcionario) => {
    if (funcionario.id === user?.id) {
      toast({
        title: 'Ação não permitida',
        description: 'Você não pode desativar sua própria conta.',
        variant: 'destructive',
      })
      return
    }

    try {
      const { error } = await supabase
        .from('usuarios')
        .update({ ativo: !funcionario.ativo })
        .eq('id', funcionario.id)

      if (error) throw error

      toast({
        title: funcionario.ativo ? 'Funcionário desativado' : 'Funcionário ativado',
        description: `O funcionário foi ${funcionario.ativo ? 'desativado' : 'ativado'}.`,
      })

      loadFuncionarios()
    } catch (error: any) {
      toast({
        title: 'Erro ao alterar status',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Carregando funcionários...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Funcionários</h1>
          <p className="text-muted-foreground">
            Gerencie os funcionários do restaurante
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewFuncionario}>
              <Plus className="mr-2 h-4 w-4" />
              Novo Funcionário
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingFuncionario
                  ? 'Editar Funcionário'
                  : 'Novo Funcionário'}
              </DialogTitle>
              <DialogDescription>
                {editingFuncionario
                  ? 'Atualize as informações do funcionário'
                  : 'Adicione um novo funcionário ao restaurante'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome Completo *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) =>
                    setFormData({ ...formData, nome: e.target.value })
                  }
                  placeholder="Nome do funcionário"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-mail *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="funcionario@email.com"
                  disabled={!!editingFuncionario}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cargo">Cargo *</Label>
                <Select
                  value={formData.cargo}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      cargo: value as Funcionario['cargo'],
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="garcom">Garçom</SelectItem>
                    <SelectItem value="cozinha">Cozinha</SelectItem>
                  </SelectContent>
                </Select>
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
                  Funcionário ativo
                </Label>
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

      <Card>
        <CardHeader>
          <CardTitle>Lista de Funcionários</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {funcionarios.map((funcionario) => {
                const CargoIcon = getCargoIcon(funcionario.cargo)
                return (
                  <TableRow key={funcionario.id}>
                    <TableCell className="font-medium">
                      {funcionario.nome}
                    </TableCell>
                    <TableCell>{funcionario.email}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${getCargoColor(funcionario.cargo)}`}
                      >
                        <CargoIcon className="h-3 w-3" />
                        {getCargoLabel(funcionario.cargo)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {funcionario.ativo ? (
                        <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
                          Inativo
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditFuncionario(funcionario)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleAtivo(funcionario)}
                          disabled={funcionario.id === user?.id}
                        >
                          {funcionario.ativo ? 'Desativar' : 'Ativar'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {funcionarios.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              Nenhum funcionário cadastrado.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

