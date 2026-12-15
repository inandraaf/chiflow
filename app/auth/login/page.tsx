'use client'

import { Suspense, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, Spinner } from '@/components/ui/feedback'
import { LoadingOverlay } from '@/components/ui/loading'

function LoginForm() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    setError('')
    setLoading(true)

    // Validasi sisi klien sebelum memanggil signIn
    if (!email || !password) {
      setError('Email dan password wajib diisi')
      setLoading(false)
      return
    }

    try {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (!res || res.error) {
        setError(
          res?.error === 'CredentialsSignin'
            ? 'Email atau password salah.'
            : res?.error || 'Login gagal. Coba lagi.'
        )
        return
      }

      router.push(callbackUrl)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
        Masuk
      </h1>
      <p className="mt-1 text-[13.5px] text-ink-3">
        Gunakan email dan password akun Anda.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="nama@email.com"
            autoFocus
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={loading}>
          {loading ? (
            <>
              <Spinner className="size-4 border-white/40 border-t-white" />
              Memproses…
            </>
          ) : (
            'Masuk'
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-ink-3">
        Belum punya akun?{' '}
        <Link
          href="/auth/register"
          className="font-medium text-brand hover:underline"
        >
          Daftar
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingOverlay label="Memuat halaman masuk…" />}>
      <LoginForm />
    </Suspense>
  )
}
