// app/auth/callback/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // O próximo passo opcional ajuda a redirecionar o usuário após o login
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = createClient()
    // Esta linha faz a troca do código temporário pela sessão real do usuário
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Retorna o usuário para uma página de erro caso a validação falhe
  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
