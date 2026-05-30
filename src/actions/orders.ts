'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getOrders(userId?: string, isAdmin: boolean = false) {
  const supabase = await createClient()
  
  let query = supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })

  if (!isAdmin && userId) {
    query = query.eq('user_id', userId)
  }

  const { data: orders, error } = await query

  if (error) throw new Error(error.message)
  return orders
}

export async function createOrder(orderData: any) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('orders')
    .insert([orderData])

  if (error) throw new Error(error.message)
  
  revalidatePath('/')
  return { success: true }
}

export async function updateOrderStatus(orderId: string, newStatus: string) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('orders')
    .update({ status: newStatus, updated_at: new Date() })
    .eq('id', orderId)

  if (error) throw new Error(error.message)
  
  // Registrar log de mudança
  await supabase
    .from('order_status_log')
    .insert([{
      order_id: orderId,
      new_status: newStatus,
      changed_at: new Date()
    }])
  
  revalidatePath('/')
  return { success: true }
}