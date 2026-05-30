// app/admin/pending-orders/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import { toast, Toaster } from 'react-hot-toast'

interface Order {
  id: number
  user_id: string
  items: any[]
  total: number
  status: string
  delivery_address: string
  payment_method: string
  customer_name: string
  customer_phone: string
  created_at: string
  confirmed_by_admin: boolean
}

export default function AdminPendingOrders() {
  const { user, loading, isAdmin } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  
  const [pendingOrders, setPendingOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [processingId, setProcessingId] = useState<number | null>(null)

  useEffect(() => {
    if (!loading) {
      if (!user || !isAdmin) {
        router.push('/')
      } else {
        loadPendingOrders()
        
        // Subscribe para novos pedidos pendentes
        const subscription = supabase
          .channel('pending_orders')
          .on('postgres_changes', 
            { event: 'INSERT', schema: 'public', table: 'orders' },
            () => loadPendingOrders()
          )
          .on('postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'orders', filter: 'confirmed_by_admin=eq.false' },
            () => loadPendingOrders()
          )
          .subscribe()

        return () => {
          subscription.unsubscribe()
        }
      }
    }
  }, [user, loading, isAdmin, router])

  const loadPendingOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('confirmed_by_admin', false)
        .neq('status', 'Cancelado')
        .order('created_at', { ascending: true })
      
      if (error) throw error
      setPendingOrders(data || [])
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error)
      toast.error('Erro ao carregar pedidos')
    } finally {
      setLoadingOrders(false)
    }
  }

  // ADMIN ACEITA O PEDIDO
  const acceptOrder = async (orderId: number) => {
    setProcessingId(orderId)
    
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          confirmed_by_admin: true,
          confirmed_at: new Date().toISOString(),
          status: 'Preparando',
          preparation_started_at: new Date().toISOString()
        })
        .eq('id', orderId)
      
      if (error) throw error
      
      toast.success(`Pedido #${orderId} aceito com sucesso!`)
      await loadPendingOrders()
      
    } catch (error) {
      console.error('Erro ao aceitar pedido:', error)
      toast.error('Erro ao aceitar pedido')
    } finally {
      setProcessingId(null)
    }
  }

  // ADMIN RECUSA O PEDIDO
  const rejectOrder = async (orderId: number) => {
    const reason = prompt('Motivo da recusa (opcional):')
    
    setProcessingId(orderId)
    
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          status: 'Cancelado',
          confirmed_by_admin: false,
          canceled_at: new Date().toISOString(),
          cancel_reason: reason || 'Pedido recusado pelo estabelecimento'
        })
        .eq('id', orderId)
      
      if (error) throw error
      
      toast.warning(`Pedido #${orderId} recusado`)
      await loadPendingOrders()
      
    } catch (error) {
      console.error('Erro ao recusar pedido:', error)
      toast.error('Erro ao recusar pedido')
    } finally {
      setProcessingId(null)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('pt-BR')
  }

  if (loading || loadingOrders) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4">Carregando pedidos pendentes...</p>
        </div>
      </div>
    )
  }

  if (!user || !isAdmin) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <Toaster position="top-right" />
      
      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="bg-white rounded-xl shadow-md p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold">📋 Pedidos Aguardando Confirmação</h1>
              <p className="text-gray-500 mt-1">Aprovando pedidos, eles começam a ser preparados</p>
            </div>
            <button
              onClick={() => router.push('/admin')}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Voltar ao Dashboard
            </button>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">✅</div>
              <h3 className="text-lg font-semibold text-gray-900">Nenhum pedido pendente</h3>
              <p className="text-gray-500 mt-1">Todos os pedidos foram confirmados!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingOrders.map((order) => (
                <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  {/* Cabeçalho do Pedido */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">🆕</span>
                        <h3 className="font-bold text-lg">Pedido #{order.id}</h3>
                        <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
                          Aguardando
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        Recebido em {formatDate(order.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-orange-500">
                        {formatPrice(order.total)}
                      </p>
                    </div>
                  </div>

                  {/* Informações do Cliente */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="font-semibold text-sm flex items-center gap-1">
                        <span>👤</span> Cliente
                      </p>
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-sm text-gray-600">📱 {order.customer_phone}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="font-semibold text-sm flex items-center gap-1">
                        <span>📍</span> Entrega
                      </p>
                      <p className="text-sm">{order.delivery_address}</p>
                      <p className="text-sm text-gray-600">💳 {order.payment_method}</p>
                    </div>
                  </div>

                  {/* Itens do Pedido */}
                  <div className="bg-gray-50 p-3 rounded-lg mb-4">
                    <p className="font-semibold text-sm mb-2">🍔 Itens do Pedido</p>
                    <div className="space-y-1">
                      {order.items.map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span>{item.name} <span className="text-gray-500">x{item.quantity}</span></span>
                          <span>{formatPrice(item.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Botões de Ação */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => acceptOrder(order.id)}
                      disabled={processingId === order.id}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {processingId === order.id ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Processando...
                        </>
                      ) : (
                        <>✅ Aceitar Pedido</>
                      )}
                    </button>
                    <button
                      onClick={() => rejectOrder(order.id)}
                      disabled={processingId === order.id}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2 rounded-lg transition-colors disabled:opacity-50"
                    >
                      ❌ Recusar Pedido
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}