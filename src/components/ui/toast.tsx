'use client'

import * as React from 'react'
import * as ToastPrimitive from '@radix-ui/react-toast'
import { CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ToastTone = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  title: string
  description?: string
  tone: ToastTone
}

interface ToastContextValue {
  toast: (input: { title: string; description?: string; tone?: ToastTone }) => void
}

const ToastContext = React.createContext<ToastContextValue | null>(null)

export function useToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>')
  return ctx
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([])

  const toast = React.useCallback<ToastContextValue['toast']>(
    ({ title, description, tone = 'info' }) => {
      const id = Date.now() + Math.random()
      setItems((prev) => [...prev, { id, title, description, tone }])
    },
    []
  )

  const remove = React.useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      <ToastPrimitive.Provider swipeDirection="right" duration={4200}>
        {children}
        {items.map((item) => (
          <ToastPrimitive.Root
            key={item.id}
            onOpenChange={(open) => {
              if (!open) remove(item.id)
            }}
            className={cn(
              'flex items-start gap-3 rounded-[var(--radius-card)] border bg-surface p-3.5 pr-9 shadow-[var(--shadow-pop)]',
              'data-[state=open]:animate-fade-up',
              item.tone === 'success' && 'border-positive-line',
              item.tone === 'error' && 'border-negative-line',
              item.tone === 'info' && 'border-line'
            )}
          >
            <span
              className={cn(
                'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full',
                item.tone === 'success' && 'text-positive',
                item.tone === 'error' && 'text-negative',
                item.tone === 'info' && 'text-brand'
              )}
            >
              {item.tone === 'error' ? (
                <AlertTriangle className="size-4" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <ToastPrimitive.Title className="text-[13px] font-semibold text-ink">
                {item.title}
              </ToastPrimitive.Title>
              {item.description ? (
                <ToastPrimitive.Description className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">
                  {item.description}
                </ToastPrimitive.Description>
              ) : null}
            </div>
            <ToastPrimitive.Close className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
              <X className="size-3.5" />
              <span className="sr-only">Tutup</span>
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-0 right-0 z-[100] flex w-full max-w-sm flex-col gap-2 p-4 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  )
}
