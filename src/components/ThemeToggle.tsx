'use client'

import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Theme = 'light' | 'dark'

const THEME_KEY = 'chiflow-theme'

function getStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(getStoredTheme)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    applyTheme(theme)
  }, [theme])

  const toggle = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    localStorage.setItem(THEME_KEY, next)
  }

  const icon = theme === 'light' ? <Moon className="size-5" /> : <Sun className="size-5" />
  const label = theme === 'light' ? 'Ganti ke Gelap' : 'Ganti ke Terang'

  if (!mounted) return null

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      className={cn(
        'flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-[13px] font-medium text-rail-ink-2 transition-colors hover:bg-rail hover:text-rail-ink',
        className
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}
