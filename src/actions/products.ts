'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getProducts() {
  const supabase = await createClient()
  
  const { data: products, error } = await supabase
    .from('products')
    .select('*')
    .order('id', { ascending: true })

  if (error) throw new Error(error.message)
  return products
}

export async function addProduct(formData: FormData) {
  const supabase = await createClient()
  
  const product = {
    name: formData.get('name'),
    description: formData.get('description'),
    price: parseFloat(formData.get('price') as string),
    image: formData.get('image'),
    category: formData.get('category'),
    is_available: formData.get('is_available') === 'true'
  }

  const { error } = await supabase
    .from('products')
    .insert([product])

  if (error) throw new Error(error.message)
  
  revalidatePath('/')
  return { success: true }
}

export async function updateProduct(id: number, formData: FormData) {
  const supabase = await createClient()
  
  const product = {
    name: formData.get('name'),
    description: formData.get('description'),
    price: parseFloat(formData.get('price') as string),
    image: formData.get('image'),
    category: formData.get('category'),
    is_available: formData.get('is_available') === 'true',
    updated_at: new Date()
  }

  const { error } = await supabase
    .from('products')
    .update(product)
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  revalidatePath('/')
  return { success: true }
}

export async function deleteProduct(id: number) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  revalidatePath('/')
  return { success: true }
}

export async function toggleProductAvailability(id: number, currentStatus: boolean) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('products')
    .update({ is_available: !currentStatus, updated_at: new Date() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  
  revalidatePath('/')
  return { success: true }
}