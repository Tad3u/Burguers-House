// app/admin/approvals/page.tsx (Versão Corrigida)
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

interface AdminRequest {
  id: number
  user_id: string
  status: string
  notes: string
  created_at: string
  user_email?: string
  user_name?: string
}

export default function AdminApprovalsPage() {
  const { user, loading, isAdmin } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  
  const [requests, setRequests] = useState<AdminRequest[]>([])
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [processingId, setProcessingId] = useState<number | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login')
      } else if (!isAdmin) {
        router.push('/')
      } else {
        loadPendingRequests()
      }
    }
  }, [user, loading, isAdmin, router])

  const loadPendingRequests = async () => {
    try {
      // Buscar solicitações pendentes com dados do usuário
      const { data: requestsData, error: requestsError } = await supabase
        .from('admin_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
      
      if (requestsError) throw requestsError
      
      // Buscar dados dos usuários
      const requestsWithUserInfo = await Promise.all(
        (requestsData || []).map(async (req) => {
          const { data: userData } = await supabase.auth.admin.getUserById(req.user_id)
          return {
            ...req,
            user_email: userData?.user?.email || 'Email não disponível',
            user_name: userData?.user?.user_metadata?.name || userData?.user?.email?.split('@')[0] || 'Usuário'
          }
        })
      )
      
      setRequests(requestsWithUserInfo)
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error)
      setMessage({ type: 'error', text: 'Erro ao carregar solicitações' })
    } finally {
      setLoadingRequests(false)
    }
  }

  const handleApprove = async (requestId: number, userId: string) => {
    setProcessingId(requestId)
    setMessage(null)
    
    try {
      // Atualizar status da solicitação
      const { error: updateError } = await supabase
        .from('admin_requests')
        .update({ 
          status: 'approved',
          notes: 'Solicitação aprovada pelo administrador',
          updated_at: new Date().toISOString()
        })
        .eq('id', requestId)
      
      if (updateError) throw updateError
      
      setMessage({ type: 'success', text: 'Solicitação aprovada com sucesso!' })
      await loadPendingRequests()
    } catch (error) {
      console.error('Erro ao aprovar:', error)
      setMessage({ type: 'error', text: 'Erro ao aprovar solicitação' })
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (requestId: number) => {
    setProcessingId(requestId)
    setMessage(null)
    
    const notes = prompt('Motivo da rejeição (opcional):')
    
    try {
      const { error: updateError } = await supabase
        .from('admin_requests')
        .update({ 
          status: 'rejected',
          notes: notes || 'Solicitação rejeitada pelo administrador',
          updated_at: new Date().toISOString()
        })
        .eq('id', requestId)
      
      if (updateError) throw updateError
      
      setMessage({ type: 'success', text: 'Solicitação rejeitada!' })
      await loadPendingRequests()
    } catch (error) {
      console.error('Erro ao rejeitar:', error)
      setMessage({ type: 'error', text: 'Erro ao rejeitar solicitação' })
    } finally {
      setProcessingId(null)
    }
  }

  if (loading || loadingRequests) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
          <p className="mt-4">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!user || !isAdmin) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">👑 Solicitações de Administrador</h1>
            <button
              onClick={() => router.push('/admin')}
              className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Voltar ao Dashboard
            </button>
          </div>

          {message && (
            <div className={`mb-4 p-3 rounded-lg ${
              message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {message.text}
            </div>
          )}

          {requests.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Nenhuma solicitação pendente</h3>
              <p className="text-gray-600">Não há solicitações de administrador aguardando aprovação.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <div key={request.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">👤</span>
                        <div>
                          <h3 className="font-semibold text-gray-900">{request.user_name}</h3>
                          <p className="text-sm text-gray-600">{request.user_email}</p>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">
                        Solicitado em: {new Date(request.created_at).toLocaleString('pt-BR')}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(request.id, request.user_id)}
                        disabled={processingId === request.id}
                        className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                      >
                        {processingId === request.id ? 'Processando...' : '✅ Aprovar'}
                      </button>
                      <button
                        onClick={() => handleReject(request.id)}
                        disabled={processingId === request.id}
                        className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                      >
                        ❌ Rejeitar
                      </button>
                    </div>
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