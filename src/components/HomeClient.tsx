// components/HomeClient.tsx
'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import Image from 'next/image'

export default function HomeClient({ initialTodos, initialProducts, initialCategories }) {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()
  const [todos, setTodos] = useState(initialTodos)
  const [products] = useState(initialProducts)
  const [categories] = useState(initialCategories)

  async function addTodo(name) {
    const { data, error } = await supabase
      .from('todos')
      .insert([{ name, user_id: user?.id, completed: false }])
      .select()
    
    if (!error && data) {
      setTodos([data[0], ...todos])
    }
  }

  // Resto do componente igual ao anterior...
}