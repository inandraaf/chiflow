'use client'

import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'

/**
 * The three source files in `public/images` are 2048x2048 square canvases with
 * a lot of transparent padding around the artwork. Rendering them directly
 * would make the logo look tiny and off-centre, so each variant declares the
 * artwork's bounding box (measured from the alpha channel) as a fraction of the
 * canvas. The artwork is then scaled up inside a clipping box of the correct
 * aspect ratio, which crops the padding away.
 */
export type LogoVariant = 'default' | 'horizontal' | 'vertical'

const SOURCES: Record<LogoVariant, { light: string; dark: string }> = {
  /** Just the "C" mark — the base logo. */
  default: {
    light: '/images/logo-chiflow-default.png',
    dark: '/images/logo-chiflow-default.png',
  },
  /** Mark on the left, "chiflow" wordmark on the right. */
  horizontal: {
    light: '/images/logo-chiflow-horizontal-black.png',
    dark: '/images/logo-chiflow-horizontal.png',
  },
  /** Mark on top, "chiflow" wordmark stacked underneath. */
  vertical: {
    light: '/images/logo-chiflow-vertical-black.png',
    dark: '/images/logo-chiflow-vertical.png',
  },
} as const

/** Artwork bounding box as a fraction of the 2048x2048 canvas. */
const ARTWORK: Record<LogoVariant, { x: number; y: number; w: number; h: number }> = {
  default: { x: 82 / 256, y: 79 / 256, w: 92 / 256, h: 98 / 256 },
  horizontal: { x: 11 / 256, y: 92 / 256, w: 234 / 256, h: 73 / 256 },
  vertical: { x: 66 / 256, y: 67 / 256, w: 124 / 256, h: 122 / 256 },
}

type LogoTheme = 'light' | 'dark' | 'system'

function useSystemTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  )

  useEffect(() => {
    const update = () =>
      setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return theme
}

type LogoProps = {
  variant?: LogoVariant
  theme?: LogoTheme
  /** Rendered height of the artwork in px. Width follows the artwork ratio. */
  height?: number
  className?: string
  alt?: string
}

export function Logo({
  variant = 'default',
  theme = 'system',
  height = 32,
  className,
  alt = 'Chiflow',
}: LogoProps) {
  const art = ARTWORK[variant]
  const width = Math.round((height * art.w) / art.h)

  // Scale the full square canvas so the artwork fills the clipping box.
  const scale = 1 / art.w
  const canvasSize = Math.round(width * scale)

  const resolvedTheme = theme === 'system' ? useSystemTheme() : theme
  const src = SOURCES[variant][resolvedTheme]

  return (
    <span
      role="img"
      aria-label={alt}
      className={cn('relative block shrink-0 overflow-hidden', className)}
      style={{ width, height }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: canvasSize,
          height: canvasSize,
          left: -Math.round(canvasSize * art.x),
          top: -Math.round(canvasSize * art.y),
        }}
      />
    </span>
  )
}
