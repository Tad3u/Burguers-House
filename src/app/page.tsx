// app/page.tsx
'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'
import Image from 'next/image'

import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/utils/supabase/client'

type Product = {
  id: number
  name: string
  description: string
  price: number
  image: string | null
  category_id: number
  is_available: boolean
}

type Category = {
  id: number
  name: string
  icon: string
  display_order: number
}

type Todo = {
  id: number
  name: string
  completed: boolean
  created_at: string
}

export default function HomePage() {
  const auth = useAuth()

  const user = auth?.user
  const isAdmin = auth?.isAdmin

  const supabase = createClient()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [todos, setTodos] = useState<Todo[]>([])

  const [selectedCategory, setSelectedCategory] =
    useState<number | null>(null)

  const [loading, setLoading] = useState(true)

  const [newTodo, setNewTodo] = useState('')

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedCategory) {
      loadProducts(selectedCategory)
    }
  }, [selectedCategory])

  async function fetchInitialData() {
    try {
      setLoading(true)

      await Promise.all([
        loadCategories(),
        loadTodos(),
      ])

    } catch (error) {
      console.error(
        'Erro ao carregar página:',
        error
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadCategories() {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order')

      if (error) throw error

      if (data?.length) {
        setCategories(data)

        setSelectedCategory(data[0].id)
      }

    } catch (error) {
      console.error(
        'Erro ao carregar categorias:',
        error
      )
    }
  }

  async function loadProducts(categoryId: number) {
    try {
      setLoading(true)

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_available', true)
        .eq('category_id', categoryId)
        .order('name')

      if (error) throw error

      setProducts(data || [])

    } catch (error) {
      console.error(
        'Erro ao carregar produtos:',
        error
      )

      setProducts([])

    } finally {
      setLoading(false)
    }
  }

  async function loadTodos() {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', {
          ascending: false,
        })
        .limit(5)

      if (error) throw error

      setTodos(data || [])

    } catch (error) {
      console.error(
        'Erro ao carregar recados:',
        error
      )
    }
  }

  async function addTodo() {
    if (!newTodo.trim() || !user) return

    try {
      const { data, error } = await supabase
        .from('todos')
        .insert([
          {
            name: newTodo.trim(),
            user_id: user.id,
            completed: false,
          },
        ])
        .select()

      if (error) throw error

      if (data?.length) {
        setTodos((prev) => [
          data[0],
          ...prev,
        ])

        setNewTodo('')
      }

    } catch (error) {
      console.error(
        'Erro ao adicionar recado:',
        error
      )
    }
  }

  async function addToCart(product: Product) {
    if (!user) return

    try {
      const { data } = await supabase
        .from('carts')
        .select('items')
        .eq('user_id', user.id)
        .single()

      const currentCart = data?.items || []

      const existingItem = currentCart.find(
        (item: any) => item.id === product.id
      )

      let updatedCart = []

      if (existingItem) {
        updatedCart = currentCart.map(
          (item: any) =>
            item.id === product.id
              ? {
                  ...item,
                  quantity: item.quantity + 1,
                }
              : item
        )
      } else {
        updatedCart = [
          ...currentCart,
          {
            ...product,
            quantity: 1,
          },
        ]
      }

      await supabase
        .from('carts')
        .upsert({
          user_id: user.id,
          items: updatedCart,
        })

      alert('Produto adicionado ao carrinho!')

    } catch (error) {
      console.error(
        'Erro ao adicionar ao carrinho:',
        error
      )
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  function formatPrice(price: number) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price)
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-gradient-to-r from-orange-500 to-orange-600 shadow-lg">

        <div className="max-w-7xl mx-auto px-4 py-4">

          <div className="flex justify-between items-center">

            <Link
              href="/"
              className="flex items-center gap-2"
            >
              <span className="text-2xl">🍔</span>

              <span className="text-xl font-bold text-white">
                Burguer&apos;s House
              </span>
            </Link>

            <div className="flex items-center gap-4">

              {user ? (
                <>
                  <Link
                    href="/cart"
                    className="text-white hover:text-orange-100"
                  >
                    🛒 Carrinho
                  </Link>

                  <Link
                    href="/orders"
                    className="text-white hover:text-orange-100"
                  >
                    📦 Pedidos
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="bg-purple-600 px-3 py-1 rounded text-white hover:bg-purple-700"
                    >
                      Admin
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="text-white hover:text-orange-100"
                  >
                    Sair
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-white hover:text-orange-100"
                  >
                    Entrar
                  </Link>

                  <Link
                    href="/register"
                    className="bg-white text-orange-600 px-4 py-2 rounded-lg font-semibold hover:bg-orange-50"
                  >
                    Cadastrar
                  </Link>
                </>
              )}

            </div>

          </div>

        </div>

      </header>

      {/* Banner */}
      <section className="bg-gradient-to-r from-orange-400 to-orange-600 text-white py-16">

        <div className="max-w-7xl mx-auto px-4 text-center">

          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Os melhores hambúrgueres artesanais
          </h1>

          <p className="text-lg md:text-xl opacity-90">
            Ingredientes frescos,
            carnes nobres e muito sabor
          </p>

        </div>

      </section>

      {/* Cardápio */}
      <main className="max-w-7xl mx-auto px-4 py-12">

        <h2 className="text-3xl font-bold text-center mb-8">
          🍔 Nosso Cardápio
        </h2>

        {/* Categorias */}
        <div className="flex flex-wrap gap-2 justify-center mb-8">

          {categories.map((cat) => (

            <button
              key={cat.id}
              onClick={() =>
                setSelectedCategory(cat.id)
              }
              className={`px-6 py-2 rounded-full font-medium transition-all ${
                selectedCategory === cat.id
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {cat.icon} {cat.name}
            </button>

          ))}

        </div>

        {/* Loading */}
        {loading && (

          <div className="flex justify-center py-12">

            <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent" />

          </div>

        )}

        {/* Produtos */}
        {!loading && (

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            {products.map((product) => (

              <div
                key={product.id}
                className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow"
              >

                <div className="h-48 bg-gradient-to-r from-orange-100 to-orange-200 flex items-center justify-center">

                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.name}
                      width={200}
                      height={200}
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-6xl">
                      🍔
                    </span>
                  )}

                </div>

                <div className="p-4">

                  <h3 className="text-xl font-bold mb-2">
                    {product.name}
                  </h3>

                  <p className="text-gray-600 text-sm mb-3">
                    {product.description}
                  </p>

                  <div className="flex justify-between items-center">

                    <span className="text-2xl font-bold text-orange-500">
                      {formatPrice(product.price)}
                    </span>

                    {user ? (
                      <button
                        onClick={() =>
                          addToCart(product)
                        }
                        className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors"
                      >
                        Adicionar
                      </button>
                    ) : (
                      <Link
                        href="/login"
                        className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                      >
                        Faça login
                      </Link>
                    )}

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

        {/* Sem produtos */}
        {!loading &&
          products.length === 0 && (

            <div className="text-center py-12">

              <p className="text-gray-500">
                Nenhum produto disponível
                nesta categoria.
              </p>

            </div>

          )}

      </main>

      {/* Todos */}
      {user && (

        <section className="max-w-7xl mx-auto px-4 py-12">

          <div className="bg-gray-100 rounded-xl p-6">

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">

              <h2 className="text-2xl font-bold">
                📝 Minha Lista de Recados
              </h2>

              <div className="flex gap-2">

                <input
                  type="text"
                  value={newTodo}
                  onChange={(e) =>
                    setNewTodo(e.target.value)
                  }
                  placeholder="Digite um recado..."
                  className="px-3 py-2 rounded-lg border border-gray-300"
                />

                <button
                  onClick={addTodo}
                  className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600"
                >
                  Adicionar
                </button>

              </div>

            </div>

            {todos.length === 0 ? (

              <p className="text-center text-gray-500 py-8">
                Nenhum recado ainda.
              </p>

            ) : (

              <ul className="space-y-3">

                {todos.map((todo) => (

                  <li
                    key={todo.id}
                    className="bg-white rounded-lg p-4 shadow flex justify-between items-center"
                  >

                    <span>{todo.name}</span>

                    <span className="text-xs text-gray-400">
                      {new Date(
                        todo.created_at
                      ).toLocaleDateString(
                        'pt-BR'
                      )}
                    </span>

                  </li>

                ))}

              </ul>

            )}

          </div>

        </section>

      )}

    </div>
  )
}