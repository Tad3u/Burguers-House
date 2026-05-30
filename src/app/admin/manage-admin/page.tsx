// src/app/admin/manage-admin/page.tsx
'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { toast } from 'react-hot-toast'

export default function ManageAdminPage() {
  const [email, setEmail] = useState('admin@burgershouse.com')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  async function updateAdminPassword() {
    if (!password || password.length < 6) {
      toast.error('Senha deve ter pelo menos 6 caracteres')
      return
    }

    setLoading(true)
    
    try {
      // Atualizar senha do admin
      const { error } = await supabase.auth.updateUser({
        password: password
      })

      if (error) throw error
      
      toast.success('Senha do administrador atualizada com sucesso!')
      setPassword('')
      
    } catch (error: any) {
      console.error('Erro:', error)
      toast.error(error.message || 'Erro ao atualizar senha')
    } finally {
      setLoading(false)
    }
  }

  async function resetAdminProfile() {
    setLoading(true)
    
    try {
      // Atualizar perfil do admin
      const { error } = await supabase
        .from('profiles')
        .update({
          name: 'Administrador',
          role: 'admin',
          is_active: true,
          updated_at: new Date().toISOString()
        })
        .eq('email', 'admin@burgershouse.com')

      if (error) throw error
      
      toast.success('Perfil do administrador resetado com sucesso!')
      
    } catch (error: any) {
      console.error('Erro:', error)
      toast.error(error.message || 'Erro ao resetar perfil')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md">
      <h1 className="text-2xl font-bold mb-6">Gerenciar Administrador</h1>
      
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2">Email do Admin</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg bg-gray-100"
          disabled
        />
        <p className="text-xs text-gray-500 mt-1">O email do administrador não pode ser alterado</p>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium mb-2">Nova Senha</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Digite a nova senha"
          className="w-full px-3 py-2 border rounded-lg focus:ring-orange-500 focus:border-orange-500"
        />
        <p className="text-xs text-gray-500 mt-1">Mínimo 6 caracteres</p>
      </div>

      <button
        onClick={updateAdminPassword}
        disabled={loading || !password}
        className="w-full bg-orange-500 text-white py-2 rounded-lg hover:bg-orange-600 disabled:opacity-50 mb-3"
      >
        {loading ? 'Atualizando...' : 'Atualizar Senha'}
      </button>

      <button
        onClick={resetAdminProfile}
        disabled={loading}
        className="w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
      >
        Resetar Perfil do Admin
      </button>

      <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
        <p className="text-sm text-yellow-800">
          ⚠️ Credenciais padrão do admin:
        </p>
        <p className="text-xs text-yellow-700 mt-1">
          Email: admin@burgershouse.com<br />
          Senha: admin123
        </p>
      </div>
    </div>
  )
}