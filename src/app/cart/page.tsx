// app/cart/page.js
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/utils/supabase/client'

export default function CartPage() {
  const auth = useAuth()
  const router = useRouter()
  const supabase = createClient()

  const user = auth?.user
  const loading = auth?.loading

  const [cart, setCart] = useState([])
  const [loadingCart, setLoadingCart] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
  })

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [loading, user, router])

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  async function fetchData() {
    setLoadingCart(true)

    await Promise.all([
      loadCart(),
      loadProfile(),
    ])

    setLoadingCart(false)
  }

  async function loadCart() {
    try {
      const { data, error } = await supabase
        .from('carts')
        .select('items')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      setCart(data?.items || [])
    } catch (error) {
      console.error('Erro ao carregar carrinho:', error)
      setCart([])
    }
  }

  async function loadProfile() {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('name, phone, address')
        .eq('id', user.id)
        .single()

      if (error) throw error

      if (data) {
        setFormData({
          name: data.name || '',
          phone: data.phone || '',
          address: data.address || '',
        })
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error)
    }
  }

  async function saveCart(updatedCart) {
    try {
      const { error } = await supabase
        .from('carts')
        .upsert({
          user_id: user.id,
          items: updatedCart,
        })

      if (error) throw error
    } catch (error) {
      console.error('Erro ao salvar carrinho:', error)
    }
  }

  async function updateQuantity(productId, newQuantity) {
    if (newQuantity < 1) {
      await removeItem(productId)
      return
    }

    const updatedCart = cart.map(item =>
      item.id === productId
        ? { ...item, quantity: newQuantity }
        : item
    )

    setCart(updatedCart)

    await saveCart(updatedCart)
  }

  async function removeItem(productId) {
    const updatedCart = cart.filter(
      item => item.id !== productId
    )

    setCart(updatedCart)

    await saveCart(updatedCart)
  }

  async function finalizeOrder() {
    if (
      !formData.name.trim() ||
      !formData.phone.trim() ||
      !formData.address.trim()
    ) {
      alert('Preencha todos os dados de entrega')
      return
    }

    if (cart.length === 0) {
      alert('Seu carrinho está vazio')
      return
    }

    setSubmitting(true)

    try {
      const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      )

      const order = {
        user_id: user.id,
        items: cart,
        total,
        status: 'Pendente',

        delivery_address: formData.address,
        payment_method: 'Dinheiro',

        customer_name: formData.name,
        customer_phone: formData.phone,
      }

      const { error } = await supabase
        .from('orders')
        .insert([order])

      if (error) throw error

      await supabase
        .from('carts')
        .upsert({
          user_id: user.id,
          items: [],
        })

      setCart([])

      alert('Pedido realizado com sucesso!')

      router.push('/orders')

    } catch (error) {
      console.error('Erro ao finalizar pedido:', error)

      alert('Erro ao realizar pedido. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  function formatPrice(price) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price)
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  if (loading || loadingCart) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-medium">
          Carregando...
        </p>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8">

      <div className="max-w-6xl mx-auto px-4">

        <h1 className="text-3xl font-bold mb-8">
          🛒 Meu Carrinho
        </h1>

        {cart.length === 0 ? (

          <div className="bg-white rounded-lg shadow-md p-12 text-center">

            <p className="text-gray-500">
              Seu carrinho está vazio
            </p>

            <Link
              href="/"
              className="text-orange-500 mt-4 inline-block hover:underline"
            >
              Ver cardápio
            </Link>

          </div>

        ) : (

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Itens */}
            <div className="lg:col-span-2 space-y-4">

              <div className="bg-white rounded-lg shadow-md p-6">

                <h2 className="text-xl font-bold mb-4">
                  Itens
                </h2>

                {cart.map(item => (

                  <div
                    key={item.id}
                    className="flex justify-between items-center py-4 border-b"
                  >

                    <div>
                      <h3 className="font-semibold">
                        {item.name}
                      </h3>

                      <p className="text-orange-500">
                        {formatPrice(item.price)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">

                      <button
                        onClick={() =>
                          updateQuantity(
                            item.id,
                            item.quantity - 1
                          )
                        }
                        className="w-8 h-8 bg-gray-200 rounded-full hover:bg-gray-300"
                      >
                        -
                      </button>

                      <span className="w-8 text-center">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() =>
                          updateQuantity(
                            item.id,
                            item.quantity + 1
                          )
                        }
                        className="w-8 h-8 bg-gray-200 rounded-full hover:bg-gray-300"
                      >
                        +
                      </button>

                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        🗑️
                      </button>

                    </div>

                  </div>

                ))}

              </div>

            </div>

            {/* Resumo */}
            <div className="space-y-4">

              <div className="bg-white rounded-lg shadow-md p-6">

                <h2 className="text-xl font-bold mb-4">
                  Dados para Entrega
                </h2>

                <div className="space-y-3">

                  <input
                    type="text"
                    placeholder="Seu nome"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        name: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg"
                  />

                  <input
                    type="tel"
                    placeholder="WhatsApp"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phone: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg"
                  />

                  <textarea
                    placeholder="Endereço completo"
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        address: e.target.value,
                      })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border rounded-lg"
                  />

                </div>

              </div>

              <div className="bg-white rounded-lg shadow-md p-6">

                <h2 className="text-xl font-bold mb-4">
                  Resumo
                </h2>

                <div className="flex justify-between text-lg font-bold">

                  <span>Total:</span>

                  <span className="text-orange-500">
                    {formatPrice(total)}
                  </span>

                </div>

                <button
                  onClick={finalizeOrder}
                  disabled={submitting}
                  className="w-full mt-4 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 disabled:opacity-50"
                >
                  {submitting
                    ? 'Processando...'
                    : '✅ Finalizar Pedido'}
                </button>

              </div>

            </div>

          </div>

        )}
      </div>
    </div>
  )
}