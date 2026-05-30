// app/orders/[id]/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'

interface Order {
  id: number
  items: any[]
  total: number
  status: string
  delivery_address: string
  payment_method: string
  customer_name: string
  created_at: string
  preparation_started_at: string
  delivery_started_at: string
  delivered_at: string
  canceled_at: string
  cancel_reason: string
}

export default function OrderTrackingPage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  
  const [order, setOrder] = useState<Order | null>(null)
  const [loadingOrder, setLoadingOrder] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      loadOrder()
      
      // Subscribe para atualizações em tempo real
      const subscription = supabase
        .channel(`order_${params.id}`)
        .on('postgres_changes', 
          { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${params.id}` },
          (payload) => {
            setOrder(payload.new as Order)
          }
        )
        .subscribe()

      return () => {
        subscription.unsubscribe()
      }
    }
  }, [user, params.id])

  const loadOrder = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', params.id)
        .single()
      
      if (error) throw error
      setOrder(data)
    } catch (error) {
      console.error('Erro ao carregar pedido:', error)
    } finally {
      setLoadingOrder(false)
    }
  }

  const getStatusInfo = (order: Order) => {
    if (order.status === 'Cancelado') {
      return {
        icon: '❌',
        color: 'bg-red-100 text-red-800',
        message: 'Pedido Cancelado',
        description: order.cancel_reason || 'Pedido foi cancelado.'
      }
    }
    
    switch (order.status) {
      case 'Preparando':
        return {
          icon: '🍔',
          color: 'bg-blue-100 text-blue-800',
          message: 'Pedido em Preparação',
          description: 'Seu pedido está sendo preparado com muito cuidado!'
        }
      case 'Saiu para entrega':
        return {
          icon: '🚚',
          color: 'bg-purple-100 text-purple-800',
          message: 'Pedido a Caminho',
          description: 'Seu pedido saiu para entrega. Fique atento!'
        }
      case 'Entregue':
        return {
          icon: '✅',
          color: 'bg-green-100 text-green-800',
          message: 'Pedido Entregue',
          description: 'Seu pedido foi entregue! Aproveite! 🎉'
        }
      default:
        return {
          icon: '📦',
          color: 'bg-gray-100 text-gray-800',
          message: order.status,
          description: 'Acompanhe o status do seu pedido.'
        }
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price)
  }

  if (loading || loadingOrder) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4">Carregando pedido...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Pedido não encontrado</p>
          <Link href="/" className="text-orange-500 mt-2 inline-block">
            Voltar ao início
          </Link>
        </div>
      </div>
    )
  }

  const statusInfo = getStatusInfo(order)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white rounded-xl shadow-md p-6">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold">🍔 Status do Pedido</h1>
            <p className="text-gray-600">Pedido #{order.id}</p>
          </div>

          {/* Status Atual */}
          <div className={`p-4 rounded-lg text-center mb-6 ${statusInfo.color}`}>
            <div className="text-5xl mb-2">{statusInfo.icon}</div>
            <p className="font-bold text-lg">{statusInfo.message}</p>
            <p className="text-sm mt-1">{statusInfo.description}</p>
          </div>

          {/* Timeline de Status */}
          <div className="mb-8">
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
              
              {/* Passo 1: Pedido Realizado */}
              <div className="relative pl-10 pb-6">
                <div className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm bg-green-500`}>
                  ✓
                </div>
                <h3 className="font-semibold">Pedido Realizado</h3>
                <p className="text-sm text-gray-500">
                  {new Date(order.created_at).toLocaleString('pt-BR')}
                </p>
              </div>

              {/* Passo 2: Em Preparação */}
              <div className="relative pl-10 pb-6">
                <div className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${
                  order.preparation_started_at ? 'bg-green-500' : 'bg-gray-300'
                }`}>
                  {order.preparation_started_at ? '✓' : '2'}
                </div>
                <h3 className="font-semibold">Em Preparação</h3>
                <p className="text-sm text-gray-500">
                  {order.preparation_started_at 
                    ? new Date(order.preparation_started_at).toLocaleString('pt-BR')
                    : 'Aguardando início da preparação...'}
                </p>
              </div>

              {/* Passo 3: Saiu para Entrega */}
              <div className="relative pl-10 pb-6">
                <div className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${
                  order.delivery_started_at ? 'bg-green-500' : 'bg-gray-300'
                }`}>
                  {order.delivery_started_at ? '✓' : '3'}
                </div>
                <h3 className="font-semibold">Saiu para Entrega</h3>
                <p className="text-sm text-gray-500">
                  {order.delivery_started_at 
                    ? new Date(order.delivery_started_at).toLocaleString('pt-BR')
                    : 'Aguardando saída para entrega...'}
                </p>
              </div>

              {/* Passo 4: Entregue */}
              <div className="relative pl-10">
                <div className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${
                  order.delivered_at ? 'bg-green-500' : 'bg-gray-300'
                }`}>
                  {order.delivered_at ? '✓' : '4'}
                </div>
                <h3 className="font-semibold">Pedido Entregue</h3>
                <p className="text-sm text-gray-500">
                  {order.delivered_at 
                    ? new Date(order.delivered_at).toLocaleString('pt-BR')
                    : 'Aguardando confirmação de entrega...'}
                </p>
              </div>
            </div>
          </div>

          {/* Detalhes do Pedido */}
          <div className="border-t pt-4">
            <h3 className="font-bold mb-2">📦 Itens do Pedido</h3>
            {order.items.map((item: any, index: number) => (
              <div key={index} className="flex justify-between text-sm py-1">
                <span>{item.name} x{item.quantity}</span>
                <span>{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t mt-2 pt-2 flex justify-between font-bold">
              <span>Total</span>
              <span className="text-orange-500">{formatPrice(order.total)}</span>
            </div>
          </div>

          {/* Informações de Entrega */}
          <div className="border-t mt-4 pt-4">
            <h3 className="font-bold mb-2">📍 Informações de Entrega</h3>
            <p className="text-sm"><strong>Endereço:</strong> {order.delivery_address}</p>
            <p className="text-sm"><strong>Pagamento:</strong> {order.payment_method}</p>
            <p className="text-sm"><strong>Contato:</strong> {order.customer_phone}</p>
          </div>

          <div className <div className="mt="mt-6 flex gap-3">
            <Link href="/products" className="-6 flex gap-3">
            <Link href="/products" className="flex-1 bgflex-1 bg-orange-orange-500-500 text-white text-white text-center py- text-center py-2 rounded2 rounded-lg">
-lg">
              Fazer novo              Fazer novo pedido pedido

                       </Link </Link>
           >
            <Link <Link href="/ href="/orders"orders" className=" className="flex-flex-1 bg1 bg-gray--gray-500 text-white text500 text-white text-center py-2 rounded-lg">
             -center py-2 rounded-lg">
              Meus Meus Pedidos Pedidos
            </Link
            </Link>
         >
          </div>
        </div </div>
        </div>
     >
      </div </div>
   >
    </div>
 </div>
  )
}