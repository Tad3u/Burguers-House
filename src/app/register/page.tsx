// app/register/page.tsx
'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { useAuth } from '@/contexts/AuthContext'

type FormData = {
  name: string
  email: string
  password: string
  confirmPassword: string
}

export default function RegisterPage() {
  const auth = useAuth()
  const router = useRouter()

  const register = auth?.register

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const [loading, setLoading] = useState(false)

  const [showPassword, setShowPassword] =
    useState(false)

  useEffect(() => {
    let timeout: NodeJS.Timeout

    if (success) {
      timeout = setTimeout(() => {
        router.push('/login')
      }, 2000)
    }

    return () => clearTimeout(timeout)
  }, [success, router])

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))

    setError('')
  }

  function validateForm() {
    const {
      name,
      email,
      password,
      confirmPassword,
    } = formData

    if (
      !name.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setError('Preencha todos os campos')
      return false
    }

    if (name.trim().length < 3) {
      setError(
        'O nome deve ter pelo menos 3 caracteres'
      )
      return false
    }

    if (password.length < 6) {
      setError(
        'A senha deve ter pelo menos 6 caracteres'
      )
      return false
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem')
      return false
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(email)) {
      setError('Digite um e-mail válido')
      return false
    }

    return true
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()

    setError('')
    setSuccess(false)

    if (!validateForm()) return

    if (!register) {
      setError(
        'Erro ao conectar com autenticação'
      )
      return
    }

    try {
      setLoading(true)

      const success = await register(
        formData.email.trim(),
        formData.password,
        formData.name.trim()
      )

      if (success) {
        setSuccess(true)
      } else {
        setError(
          'Erro ao criar conta. Tente novamente.'
        )
      }

    } catch (error) {
      console.error(
        'Erro ao cadastrar:',
        error
      )

      setError(
        'Erro inesperado. Tente novamente.'
      )

    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">

      <div className="max-w-md w-full space-y-8">

        {/* Header */}
        <div className="text-center">

          <div className="mx-auto h-24 w-24 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg">

            <span className="text-5xl font-bold text-white">
              B
            </span>

          </div>

          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Criar Conta
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Cadastre-se para fazer pedidos
          </p>

        </div>

        {/* Form */}
        <form
          className="mt-8 space-y-6"
          onSubmit={handleSubmit}
        >

          <div className="space-y-4">

            {/* Nome */}
            <div>

              <label
                htmlFor="name"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Nome completo *
              </label>

              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Digite seu nome completo"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />

            </div>

            {/* Email */}
            <div>

              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                E-mail *
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="seu@email.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />

            </div>

            {/* Senha */}
            <div>

              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Senha *
              </label>

              <div className="relative">

                <input
                  id="password"
                  name="password"
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? 'Ocultar senha'
                      : 'Mostrar senha'
                  }
                  className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>

              </div>

            </div>

            {/* Confirmar senha */}
            <div>

              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Confirmar Senha *
              </label>

              <input
                id="confirmPassword"
                name="confirmPassword"
                type={
                  showPassword
                    ? 'text'
                    : 'password'
                }
                autoComplete="new-password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Digite a senha novamente"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />

            </div>

          </div>

          {/* Erro */}
          {error && (

            <div className="bg-red-50 border border-red-200 text-red-600 text-sm text-center p-3 rounded-lg">

              {error}

            </div>

          )}

          {/* Sucesso */}
          {success && (

            <div className="bg-green-50 border border-green-200 text-green-600 text-sm text-center p-3 rounded-lg">

              Conta criada com sucesso!
              Redirecionando para login...

            </div>

          )}

          {/* Botão */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-white font-medium bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >

            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                <span>Cadastrando...</span>
              </>
            ) : (
              'Cadastrar'
            )}

          </button>

        </form>

        {/* Login */}
        <div className="text-center">

          <Link
            href="/login"
            className="text-sm font-medium text-orange-600 hover:text-orange-500 transition-colors"
          >
            Já tem conta? Faça login →
          </Link>

        </div>

      </div>
    </div>
  )
}