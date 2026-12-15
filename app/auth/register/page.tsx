'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, Spinner } from '@/components/ui/feedback'
import { LoadingOverlay } from '@/components/ui/loading'

export default function RegisterPage() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const confirm = formData.get('confirm') as string
    const name = (formData.get('name') as string) || undefined

    setError('')

    if (password !== confirm) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Pendaftaran gagal.')
        return
      }

      const signInRes = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (!signInRes || signInRes.error) {
        router.push('/auth/login')
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Terjadi kesalahan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
        Buat akun
      </h1>
      <p className="mt-1 text-[13.5px] text-ink-3">
        Mulai pantau runway dan tagihan Anda dalam satu tempat.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nama</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Nama lengkap"
            autoFocus
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="nama@email.com"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Minimal 6 karakter"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirm">Konfirmasi password</Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Ulangi password"
          />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={loading}>
          {loading ? (
            <>
              <Spinner className="size-4 border-white/40 border-t-white" />
              Memproses…
            </>
          ) : (
            'Daftar'
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-ink-3">
        Sudah punya akun?{' '}
        <Link
          href="/auth/login"
          className="font-medium text-brand hover:underline"
        >
          Masuk
        </Link>
      </p>
    </div>
  )
}
