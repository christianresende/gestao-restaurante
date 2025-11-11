import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { Save, Building2 } from 'lucide-react'

/**
 * Interface para dados do restaurante
 */
interface RestauranteData {
  nome: string
  endereco: string | null
  telefone: string | null
  email: string | null
  horario_funcionamento: string | null
  logo_url: string | null
}

/**
 * Página de configurações do restaurante
 */
export default function Configuracoes() {
  const { restauranteId } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState<RestauranteData>({
    nome: '',
    endereco: '',
    telefone: '',
    email: '',
    horario_funcionamento: '',
    logo_url: null,
  })
  const { toast } = useToast()

  useEffect(() => {
    if (!restauranteId) return
    loadRestaurante()
  }, [restauranteId])

  /**
   * Carrega os dados do restaurante
   */
  const loadRestaurante = async () => {
    if (!restauranteId) return

    try {
      const { data, error } = await supabase
        .from('restaurantes')
        .select('*')
        .eq('id', restauranteId)
        .single()

      if (error) throw error

      if (data) {
        setFormData({
          nome: data.nome || '',
          endereco: data.endereco || '',
          telefone: data.telefone || '',
          email: data.email || '',
          horario_funcionamento: data.horario_funcionamento || '',
          logo_url: data.logo_url,
        })
      }
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar dados',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Salva as configurações do restaurante
   */
  const handleSave = async () => {
    if (!restauranteId) return

    setSaving(true)
    try {
      const { error } = await supabase
        .from('restaurantes')
        .update({
          nome: formData.nome,
          endereco: formData.endereco || null,
          telefone: formData.telefone || null,
          email: formData.email || null,
          horario_funcionamento: formData.horario_funcionamento || null,
        })
        .eq('id', restauranteId)

      if (error) throw error

      toast({
        title: 'Configurações salvas!',
        description: 'As informações do restaurante foram atualizadas.',
      })
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  /**
   * Faz upload do logo
   */
  const handleLogoUpload = async (file: File) => {
    if (!restauranteId) return

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `logo.${fileExt}`
      const filePath = `${restauranteId}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('restaurante-logos')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from('restaurante-logos').getPublicUrl(filePath)

      const { error: updateError } = await supabase
        .from('restaurantes')
        .update({ logo_url: publicUrl })
        .eq('id', restauranteId)

      if (updateError) throw updateError

      setFormData({ ...formData, logo_url: publicUrl })

      toast({
        title: 'Logo atualizado!',
        description: 'O logo do restaurante foi atualizado.',
      })
    } catch (error: any) {
      toast({
        title: 'Erro ao fazer upload',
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
          <p className="text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configurações</h1>
        <p className="text-muted-foreground">
          Gerencie as configurações do restaurante
        </p>
      </div>

      {/* Dados do Restaurante */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Dados do Restaurante
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome do Restaurante *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={(e) =>
                setFormData({ ...formData, nome: e.target.value })
              }
              placeholder="Nome do restaurante"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endereco">Endereço</Label>
            <Input
              id="endereco"
              value={formData.endereco || ''}
              onChange={(e) =>
                setFormData({ ...formData, endereco: e.target.value })
              }
              placeholder="Rua, número, bairro, cidade"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone</Label>
              <Input
                id="telefone"
                value={formData.telefone || ''}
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
                value={formData.email || ''}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="contato@restaurante.com"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="horario_funcionamento">Horário de Funcionamento</Label>
            <Input
              id="horario_funcionamento"
              value={formData.horario_funcionamento || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  horario_funcionamento: e.target.value,
                })
              }
              placeholder="Ex: Segunda a Sexta: 11h às 22h | Sábado e Domingo: 12h às 23h"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="logo">Logo do Restaurante</Label>
            <Input
              id="logo"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  handleLogoUpload(file)
                }
              }}
            />
            {formData.logo_url && (
              <div className="mt-2">
                <img
                  src={formData.logo_url}
                  alt="Logo"
                  className="h-32 w-32 rounded-lg object-cover"
                />
              </div>
            )}
          </div>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </CardContent>
      </Card>

      {/* Integração Stripe */}
      <Card>
        <CardHeader>
          <CardTitle>Assinatura e Pagamentos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Configure a integração com o Stripe para gerenciar assinaturas e
            pagamentos.
          </p>
          <Button variant="outline" disabled>
            Configurar Stripe (Em desenvolvimento)
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

