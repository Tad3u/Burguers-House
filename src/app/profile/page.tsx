// app/profile/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { toast, Toaster } from 'react-hot-toast'
import Link from 'next/link'

export default function ProfilePage() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  })
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSpent: 0,
    memberSince: ''
  })

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadUserProfile()
      loadUserStats()
    }
  }, [user])

  const loadUserProfile = async () => {
    if (!user) return
    
    setProfile({
      name: user.user_metadata?.name || '',
      email: user.email || '',
      phone: user.user_metadata?.phone || '',
      address: user.user_metadata?.address || ''
    })
  }

  const loadUserStats = async () => {
    if (!user?.id) return
    
    try {
      // Buscar pedidos do usuário
      const { data: orders } = await supabase
        .from('orders')
        .select('total, created_at')
        .eq('user_id', user.id)
        .eq('status', 'Entregue')
      
      const totalOrders = orders?.length || 0
      const totalSpent = orders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0
      
      // Data do primeiro pedido ou data de criação
      const memberSince = orders?.[0]?.created_at || user.created_at || new Date().toISOString()
      
      setStats({
        totalOrders,
        totalSpent,
        memberSince: new Date(memberSince).toLocaleDateString('pt-BR')
      })
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          name: profile.name,
          phone: profile.phone,
          address: profile.address
        }
      })
      
      if (error) throw error
      
      toast.success('Perfil atualizado com sucesso!')
      setIsEditing(false)
      
    } catch (error) {
      console.error('Erro ao salvar perfil:', error)
      toast.error('Erro ao salvar perfil')
    } finally {
      setSaving(false)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4">Carregando perfil...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50 py-8">
      <Toaster position="top-right" />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">👤 Meu Perfil</h1>
              <p className="text-gray-600 mt-1">Gerencie suas informações pessoais</p>
            </div>
            <Link
              href="/"
              className="text-orange-500 hover:text-orange-600 transition-colors"
            >
              ← Voltar
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Informações Pessoais */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Informações Pessoais</h2>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-orange-500 hover:text-orange-600 flex items-center gap-1"
                  >
                    ✏️ Editar
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setIsEditing(false)
                        loadUserProfile()
                      }}
                      className="px-3 py-1 text-gray-600 hover:text-gray-800"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="px-3 py-1 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50"
                    >
                      {saving ? 'Salvando...' : 'Salvar'}
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {/* Nome */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome Completo
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    />
                  ) : (
                    <p className="text-gray-900">{profile.name || 'Não informado'}</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    E-mail
                  </label>
                  <p className="text-gray-900">{profile.email}</p>
                  <p className="text-xs text-gray-500 mt-1">O e-mail não pode ser alterado</p>
                </div>

                {/* Telefone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    WhatsApp
                  </label>
                  {isEditing ? (
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      placeholder="(11) 99999-9999"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    />
                  ) : (
                    <p className="text-gray-900">{profile.phone || 'Não informado'}</p>
                  )}
                </div>

                {/* Endereço */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Endereço de Entrega
                  </label>
                  {isEditing ? (
                    <textarea
                      value={profile.address}
                      onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                      rows={3}
                      placeholder="Rua, número, bairro, complemento"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                    />
                  ) : (
                    <p className="text-gray-900">{profile.address || 'Não informado'}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar com Estatísticas */}
          <div className="space-y-6">
            {/* Card do Usuário */}
            <div className="bg-white rounded-xl shadow-md p-6 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full flex items-center justify-center text-white text-4xl font-bold mx-auto mb-4">
                {profile.name.charAt(0).toUpperCase() || 'U'}
              </div>
              <h3 className="text-lg font-semibold text-gray-900">{profile.name || 'Usuário'}</h3>
              <p className="text-sm text-gray-500">{profile.email}</p>
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-gray-500">Membro desde</p>
                <p className="text-sm font-semibold">{stats.memberSince || 'Hoje'}</p>
              </div>
            </div>

            {/* Estatísticas */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="font-bold mb-4">📊 Estatísticas</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total de Pedidos</span>
                  <span className="font-bold text-orange-500">{stats.totalOrders}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Gasto</span>
                  <span className="font-bold text-green-600">{formatCurrency(stats.totalSpent)}</span>
                </div>
              </div>
            </div>

            {/* Ações Rápidas */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="font-bold mb-4">⚡ Ações Rápidas</h3>
              <div className="space-y-2">
                <Link
                  href="/orders"
                  className="block w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg transition-colors"
                >
                  📦 Meus Pedidos
                </Link>
                <Link
                  href="/cart"
                  className="block w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg transition-colors"
                >
                  🛒 Meu Carrinho
                </Link>
                <button
                  onClick={async () => {
                    await logout()
                    router.push('/login')
                  }}
                  className="block w-full text-center bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg transition-colors"
                >
                  🚪 Sair da Conta
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Últimos Pedidos (Preview) */}
        <div className="mt-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">📦 Últimos Pedidos</h2>
              <Link href="/orders" className="text-orange-500 text-sm hover:text-orange-600">
                Ver todos →
              </Link>
            </div>
            
            <div className="text-center py-8 text-gray-500">
              <p>Visualize seus pedidos na página de <Link href="/orders" className="text-orange-500">Meus Pedidos</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}