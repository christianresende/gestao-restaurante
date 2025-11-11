import { createClient } from '@supabase/supabase-js'

/**
 * URL do projeto Supabase
 * Substitua pela URL do seu projeto
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''

/**
 * Chave pública do Supabase (anon key)
 * Substitua pela chave do seu projeto
 */
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Variáveis de ambiente do Supabase não configuradas')
}

/**
 * Cliente Supabase para operações do lado do cliente
 * Usa a chave anon que respeita as políticas RLS
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})

/**
 * Tipos TypeScript para as tabelas do banco de dados
 */
export type Database = {
  public: {
    Tables: {
      restaurantes: {
        Row: {
          id: string
          nome: string
          endereco: string | null
          telefone: string | null
          email: string | null
          horario_funcionamento: string | null
          logo_url: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['restaurantes']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['restaurantes']['Insert']>
      }
      usuarios: {
        Row: {
          id: string
          restaurante_id: string
          email: string
          nome: string
          cargo: 'admin' | 'garcom' | 'cozinha'
          ativo: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['usuarios']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['usuarios']['Insert']>
      }
      mesas: {
        Row: {
          id: string
          restaurante_id: string
          numero: string
          capacidade: number
          status: 'livre' | 'ocupada' | 'reservada'
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['mesas']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['mesas']['Insert']>
      }
      cardapio: {
        Row: {
          id: string
          restaurante_id: string
          nome: string
          descricao: string | null
          preco: number
          categoria: string
          imagem_url: string | null
          ativo: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cardapio']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['cardapio']['Insert']>
      }
      pedidos: {
        Row: {
          id: string
          restaurante_id: string
          mesa_id: string | null
          usuario_id: string
          status: 'em_preparo' | 'pronto' | 'entregue' | 'cancelado'
          valor_total: number
          observacoes: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['pedidos']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['pedidos']['Insert']>
      }
      pedido_itens: {
        Row: {
          id: string
          pedido_id: string
          item_cardapio_id: string
          quantidade: number
          preco_unitario: number
          subtotal: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['pedido_itens']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['pedido_itens']['Insert']>
      }
      estoque: {
        Row: {
          id: string
          restaurante_id: string
          nome: string
          quantidade: number
          unidade_medida: string
          estoque_minimo: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['estoque']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['estoque']['Insert']>
      }
      reservas: {
        Row: {
          id: string
          restaurante_id: string
          mesa_id: string
          nome_cliente: string
          telefone: string | null
          email: string | null
          data_hora: string
          numero_pessoas: number
          observacoes: string | null
          status: 'confirmada' | 'cancelada' | 'concluida'
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['reservas']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['reservas']['Insert']>
      }
    }
  }
}

