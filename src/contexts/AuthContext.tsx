import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/ui/use-toast'

/**
 * Tipos para o contexto de autenticação
 */
interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  restauranteId: string | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, nome: string) => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

/**
 * Provider de autenticação que gerencia o estado de login do usuário
 * e integra com o Supabase Auth
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [restauranteId, setRestauranteId] = useState<string | null>(null)
  const { toast } = useToast()

  /**
   * Busca o restaurante associado ao usuário logado
   */
  const fetchRestauranteId = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('restaurante_id')
        .eq('id', userId)
        .single()

      if (error) throw error
      if (data) {
        setRestauranteId(data.restaurante_id)
      }
    } catch (error) {
      console.error('Erro ao buscar restaurante:', error)
    }
  }

  /**
   * Inicializa a sessão e monitora mudanças de autenticação
   */
  useEffect(() => {
    // Verifica sessão atual
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchRestauranteId(session.user.id)
      }
      setLoading(false)
    })

    // Monitora mudanças de autenticação
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchRestauranteId(session.user.id)
      } else {
        setRestauranteId(null)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  /**
   * Realiza login do usuário
   */
  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        await fetchRestauranteId(data.user.id)
        toast({
          title: 'Login realizado com sucesso!',
          description: 'Bem-vindo ao sistema de gestão.',
        })
      }
    } catch (error: any) {
      toast({
        title: 'Erro ao fazer login',
        description: error.message || 'Verifique suas credenciais.',
        variant: 'destructive',
      })
      throw error
    }
  }

  /**
   * Registra novo usuário
   */
  const signUp = async (email: string, password: string, nome: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nome,
          },
        },
      })

      if (error) throw error

      toast({
        title: 'Cadastro realizado!',
        description: 'Verifique seu e-mail para confirmar a conta.',
      })
    } catch (error: any) {
      toast({
        title: 'Erro ao cadastrar',
        description: error.message || 'Tente novamente mais tarde.',
        variant: 'destructive',
      })
      throw error
    }
  }

  /**
   * Realiza logout do usuário
   */
  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      setUser(null)
      setSession(null)
      setRestauranteId(null)

      toast({
        title: 'Logout realizado',
        description: 'Você foi desconectado com sucesso.',
      })
    } catch (error: any) {
      toast({
        title: 'Erro ao fazer logout',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  /**
   * Envia e-mail para reset de senha
   */
  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) throw error

      toast({
        title: 'E-mail enviado!',
        description: 'Verifique sua caixa de entrada para redefinir a senha.',
      })
    } catch (error: any) {
      toast({
        title: 'Erro ao enviar e-mail',
        description: error.message || 'Tente novamente mais tarde.',
        variant: 'destructive',
      })
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        restauranteId,
        signIn,
        signUp,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Hook para acessar o contexto de autenticação
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}

