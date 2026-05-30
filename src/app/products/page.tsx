// app/products/page.tsx (Versão Completamente Atualizada)
'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import { toast, Toaster } from 'react-hot-toast'

// Tipos
interface Product {
  id: number
  name: string
  description: string
  price: number
  image: string
  category_id: number
  is_available: boolean
  preparation_time: number
}

interface Category {
  id: number
  name: string
  slug: string
  icon: string
  display_order: number
}

interface CartItem {
  id: number
  name: string
  price: number
  quantity: number
  image: string
}

// Componente de Loading
const LoadingSpinner = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
      <p className="mt-4 text-gray-600">Carregando cardápio...</p>
    </div>
  </div>
)

// Componente do Card do Produto
const ProductCard = ({ 
  product, 
  onAddToCart, 
  isAdding 
}: { 
  product: Product, 
  onAddToCart: (product: Product) => void,
  isAdding: boolean
}) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price)
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      <div className="h-48 bg-gradient-to-r from-orange-100 to-orange-200 flex items-center justify-center relative">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
            priority={false}
          />
        ) : (
          <span className="text-6xl" role="img" aria-label="Hambúrguer">🍔</span>
        )}
        {!product.is_available && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <span className="text-white font-bold text-lg px-3 py-1 bg-red-500 rounded-full">
              INDISPONÍVEL
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-xl font-bold mb-2 text-gray-800">{product.name}</h3>
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
        <div className="flex justify-between items-center mb-4">
          <span className="text-2xl font-bold text-orange-500">
            {formatPrice(product.price)}
          </span>
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <span>⏱️</span> {product.preparation_time} min
          </span>
        </div>
        <button
          onClick={() => onAddToCart(product)}
          disabled={!product.is_available || isAdding}
          className={`w-full font-bold py-2 rounded-lg transition-all duration-300 transform hover:scale-[1.02] active:scale-95 ${
            product.is_available
              ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isAdding ? (
            <div className="flex items-center justify-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Adicionando...</span>
            </div>
          ) : (
            product.is_available ? 'Adicionar ao Carrinho +' : 'Indisponível'
          )}
        </button>
      </div>
    </div>
  )
}

// Componente do Botão de Categoria
const CategoryButton = ({ 
  category, 
  isSelected, 
  onClick 
}: { 
  category: Category, 
  isSelected: boolean, 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={`px-6 py-2 rounded-full font-medium transition-all duration-300 whitespace-nowrap ${
      isSelected
        ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md transform scale-[1.02]'
        : 'bg-white text-gray-700 hover:bg-gray-100 hover:scale-[1.02]'
    }`}
  >
    {category.icon} {category.name}
  </button>
)

export default function ProductsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  
  // Estados
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [addingProductId, setAddingProductId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cartItemsCount, setCartItemsCount] = useState(0)
  
  // Refs
  const abortControllerRef = useRef<AbortController | null>(null)

  // Memoização
  const totalCartItems = useMemo(() => {
    return cart.reduce((total, item) => total + item.quantity, 0)
  }, [cart])

  // Atualizar contador do carrinho
  useEffect(() => {
    setCartItemsCount(totalCartItems)
  }, [totalCartItems])

  // Formatação de preço
  const formatPrice = useCallback((price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price)
  }, [])

  // Carregar categorias
  const loadCategories = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order')
      
      if (error) throw error
      
      if (data && data.length > 0) {
        setCategories(data)
        if (selectedCategory === null) {
          setSelectedCategory(data[0].id)
        }
      }
    } catch (err: any) {
      console.error('Erro ao carregar categorias:', err)
      toast.error('Erro ao carregar categorias')
    }
  }, [supabase, selectedCategory])

  // Carregar produtos
  const loadProducts = useCallback(async () => {
    try {
      setLoadingProducts(true)
      setError(null)
      
      let query = supabase
        .from('products')
        .select('*')
        .eq('is_available', true)
      
      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory)
      }
      
      const { data, error } = await query.order('name')
      
      if (error) throw error
      
      setProducts(data || [])
    } catch (err: any) {
      console.error('Erro ao carregar produtos:', err)
      setError('Erro ao carregar produtos. Tente novamente.')
      setProducts([])
    } finally {
      setLoadingProducts(false)
    }
  }, [supabase, selectedCategory])

  // Carregar carrinho do banco
  const loadCart = useCallback(async () => {
    if (!user?.id) return
    
    try {
      const { data, error } = await supabase
        .from('carts')
        .select('items')
        .eq('user_id', user.id)
        .single()
      
      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar carrinho:', error)
      }
      
      if (data?.items && Array.isArray(data.items)) {
        setCart(data.items)
      } else {
        setCart([])
      }
    } catch (err) {
      console.error('Erro:', err)
      setCart([])
    }
  }, [supabase, user?.id])

  // Salvar carrinho no banco
  const saveCartToDatabase = useCallback(async (newCart: CartItem[]) => {
    if (!user?.id) return false
    
    try {
      const { error } = await supabase
        .from('carts')
        .upsert({
          user_id: user.id,
          items: newCart,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })
      
      if (error) throw error
      return true
    } catch (error) {
      console.error('Erro ao salvar carrinho:', error)
      return false
    }
  }, [supabase, user?.id])

  // Adicionar ao carrinho - FUNÇÃO CORRIGIDA
  const addToCart = useCallback(async (product: Product) => {
    if (!user?.id) {
      toast.error('Faça login para adicionar itens ao carrinho')
      router.push('/login')
      return
    }
    
    if (!product.is_available) {
      toast.error('Este produto está indisponível no momento')
      return
    }
    
    setAddingProductId(product.id)
    
    try {
      // Buscar carrinho atual primeiro para garantir sincronia
      const { data: currentCartData, error: fetchError } = await supabase
        .from('carts')
        .select('items')
        .eq('user_id', user.id)
        .single()
      
      let currentItems: CartItem[] = []
      
      if (!fetchError && currentCartData?.items) {
        currentItems = Array.isArray(currentCartData.items) ? currentCartData.items : []
      }
      
      // Verificar se produto já existe no carrinho
      const existingItemIndex = currentItems.findIndex(item => item.id === product.id)
      let newCart: CartItem[]
      
      if (existingItemIndex !== -1) {
        // Incrementar quantidade
        newCart = currentItems.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      } else {
        // Adicionar novo item
        newCart = [...currentItems, {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          image: product.image
        }]
      }
      
      // Salvar no banco
      const saved = await saveCartToDatabase(newCart)
      
      if (saved) {
        setCart(newCart)
        toast.success(`${product.name} adicionado ao carrinho!`, {
          duration: 2000,
          position: 'bottom-center',
          icon: '🛒'
        })
      } else {
        throw new Error('Erro ao salvar carrinho')
      }
      
    } catch (err) {
      console.error('Erro ao adicionar ao carrinho:', err)
      toast.error('Erro ao adicionar ao carrinho. Tente novamente.')
      // Recarregar carrinho para garantir consistência
      await loadCart()
    } finally {
      setAddingProductId(null)
    }
  }, [user, saveCartToDatabase, loadCart, router])

  // Verificar autenticação
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  // Carregar dados iniciais
  useEffect(() => {
    if (user) {
      loadCategories()
      loadCart()
    }
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  // Carregar produtos quando categoria mudar
  useEffect(() => {
    if (user && selectedCategory !== null) {
      loadProducts()
    }
  }, [user, selectedCategory, loadProducts])

  // Estados de loading
  if (authLoading) {
    return <LoadingSpinner />
  }

  if (!user) {
    return null
  }

  // Estado de erro
  if (error && products.length === 0 && !loadingProducts) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-7xl mb-4">😕</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Ops! Algo deu errado</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => loadProducts()}
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-2 px-6 rounded-lg transition-all"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50">
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 2000,
            iconTheme: {
              primary: '#22c55e',
              secondary: '#fff',
            },
          },
          error: {
            duration: 3000,
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-orange-500 bg-clip-text text-transparent">
              🍔 Cardápio
            </h1>
            <p className="text-gray-600 mt-2">
              Escolha seu hambúrguer favorito
            </p>
          </div>
          
          <Link
            href="/cart"
            className="relative bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 flex items-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105"
          >
            🛒 Ver Carrinho
            {cartItemsCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center animate-pulse ring-2 ring-white">
                {cartItemsCount}
              </span>
            )}
          </Link>
        </div>

        {/* Categorias */}
        {categories.length > 0 && (
          <div className="flex gap-2 mb-8 overflow-x-auto pb-3 scrollbar-hide">
            {categories.map(cat => (
              <CategoryButton
                key={cat.id}
                category={cat}
                isSelected={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
              />
            ))}
          </div>
        )}

        {/* Loading produtos */}
        {loadingProducts && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500"></div>
          </div>
        )}

        {/* Grid de Produtos */}
        {!loadingProducts && (
          <>
            {products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={addToCart}
                    isAdding={addingProductId === product.id}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="text-7xl mb-4">🍔</div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">Nenhum produto disponível</h3>
                <p className="text-gray-500">
                  Não há produtos disponíveis nesta categoria no momento.
                </p>
                <p className="text-gray-400 text-sm mt-2">
                  Volte em breve para novas opções!
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  )
}