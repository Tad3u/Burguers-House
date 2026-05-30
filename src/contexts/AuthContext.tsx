// src/contexts/AuthContext.tsx
'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Provider } from '@supabase/supabase-js'

interface AuthContextType {
  user: any
  profile: any
  loading: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<boolean>
  loginWithProvider: (provider: Provider) => Promise<boolean>
  register: (email: string, password: string, name: string) => Promise<boolean>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Obter sessão atual
        const { data: { session } } = await supabase.auth.getSession()
        setUser(session?.user || null)
        
        if (session?.user) {
          await fetchProfile(session.user.id)
        }
      } catch (err) {
        console.error('Erro na inicialização:', err)
      } finally {
        setLoading(false)
      }
    }

    initAuth()

    // Escutar mudanças na autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event)
      setUser(session?.user || null)
      
      if (session?.user) {
        await fetchProfile(session.user.id)
        router.refresh()
      } else {
        setProfile(null)
        setIsAdmin(false)
      }
      setLoading(false)
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [])

  // Função para buscar perfil do usuário
  async function fetchProfile(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // Perfil não existe, criar
          await createProfile(userId)
        } else {
          console.error('Erro ao buscar perfil:', error)
        }
        return
      }

      if (data) {
        setProfile(data)
        setIsAdmin(data.role === 'admin')
      }
    } catch (err) {
      console.error('Erro ao buscar perfil:', err)
    }
  }

  // Função para criar perfil do usuário
  async function createProfile(userId: string) {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      const userEmail = currentUser?.email
      const userName = currentUser?.user_metadata?.full_name || 
                      currentUser?.user_metadata?.name || 
                      userEmail?.split('@')[0]

      const role = userEmail === 'admin@burgershouse.com' ? 'admin' : 'cliente'

      const { error } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          email: userEmail,
          name: userName,
          role: role,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })

      if (error) {
        console.error('Erro ao criar perfil:', error)
      } else {
        console.log('Perfil criado com sucesso!')
        await fetchProfile(userId)
      }
    } catch (err) {
      console.error('Erro ao criar perfil:', err)
    }
  }

  // Login com email e senha
  async function login(email: string, password: string) {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      if (error) throw error
      return true
    } catch (error: any) {
      console.error('Erro no login:', error.message)
      return false
    }
  }

  // Login com provedor (Google, etc)
  async function loginWithProvider(provider: Provider) {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: false,
        }
      })

      if (error) throw error
      return true
    } catch (error: any) {
      console.error(`Erro no login com ${provider}:`, error.message)
      return false
    }
  }

  // Registro de novo usuário
  async function register(email: string, password: string, name: string) {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name }
        }
      })
      if (error) throw error
      return true
    } catch (error: any) {
      console.error('Erro no registro:', error.message)
      return false
    }
  }

  // Logout
  async function logout() {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
    setIsAdmin(false)
    router.push('/')
    router.refresh()
  }

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      isAdmin,
      login,
      loginWithProvider,
      register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}