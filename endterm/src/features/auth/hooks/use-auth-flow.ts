import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { authErrorMessage } from '@/common/api/requests/auth'
import { loginSchema, signupSchema } from '../credentials.schema'
import { authStore } from '../stores/auth-store'

function returnPath(value: unknown): string {
  if (typeof value === 'string' && /^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return value
  return '/walls'
}

export function useAuthFlow(mode: 'login' | 'signup') {
  const location = useLocation()
  const navigate = useNavigate()
  const from = returnPath(location.state?.from)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const schema = mode === 'login' ? loginSchema : signupSchema
    const validated = schema.safeParse({
      email: fields.get('email'),
      password: fields.get('password'),
      confirmation: fields.get('confirmation'),
    })

    if (!validated.success) {
      setError(validated.error.issues[0]?.message ?? 'Check your sign-in details.')
      return
    }

    setPending(true)
    setError('')
    try {
      await authStore.signIn(mode, validated.data.email, validated.data.password)
      form.reset()
      navigate(from, { replace: true })
    } catch (failure) {
      setError(authErrorMessage(failure))
    } finally {
      setPending(false)
    }
  }

  return { error, pending, submit, from }
}
