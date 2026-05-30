// components/AdminRequestNotification.tsx
'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/utils/supabase/client'

export default function AdminRequestNotification() {
  const { user } = useAuth()
  const supabase = createClient()
  const [showNotification, setShowNotification] = useState(false)

  useEffect(() => {
    if (user) {
      checkRequestStatus()
    }
  }, [user])

  const checkRequestStatus = async () => {
    const { data, error } = await supabase
      .from('admin_requests')
      .select('status')
      .eq('user_id', user?.id)
      .single()

    if (data?.status === 'approved' && !localStorage.getItem('admin_notification_shown')) {
      setShowNotification(true)
      localStorage.setItem('admin_notification_shown', 'true')
    }
  }

  if (!showNotification) return null

  return (
    <div className="fixed bottom-4 right-4 bg-green-500 text-white p-4 rounded-lg shadow-lg z-50 animate-slide-up">
      <div className="flex items-center gap-3">
        <span className="text-2xl">👑</span>
        <div>
          <p className="font-semibold">Parabéns!</p>
          <p className="text-sm">Sua solicitação de admin foi aprovada!</p>
        </div>
        <button onClick={() => setShowNotification(false)} className="ml-4 text-white hover:text-gray-200">
          ✕
        </button>
      </div>
    </div>
  )
}