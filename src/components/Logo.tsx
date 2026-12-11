import { cn } from '@/lib/utils'

/**
 * The three source files in `public/images` are 2048x2048 square canvases with
 * a lot of transparent padding around the artwork. Rendering them directly
 * would make the logo look tiny and off-centre, so each variant declares the
 * artwork's bounding box (measured from the alpha channel) as a fraction of the
 * canvas. The artwork is then scaled up inside a clipping box of the correct
 * aspect ratio, which crops the padding away.
 */
const SOURCES = {
  /** Just the "C" mark — the base logo. */
  default: '/images/logo-chiflow-default.png',
  /** Mark on the left, "chiflow" wordmark on the right. */
  horizontal: '/images/logo-chiflow-horizontal.png',
  /** Mark on top, "chiflow" wordmark stacked underneath. */
  vertical: '/images/logo-chiflow-vertical.png',
} as const

export type LogoVariant = keyof typeof SOURCES

/** Artwork bounding box as a fraction of the 2048x2048 canvas. */
const ARTWORK: Record<LogoVariant, { x: number; y: number; w: number; h: number }> = {
  default: { x: 82 / 256, y: 79 / 256, w: 92 / 256, h: 98 / 256 },
  horizontal: { x: 11 / 256, y: 92 / 256, w: 234 / 256, h: 73 / 256 },
  vertical: { x: 66 / 256, y: 67 / 256, w: 124 / 256, h: 122 / 256 },
}

type LogoProps = {
  variant?: LogoVariant
  /** Rendered height of the artwork in px. Width follows the artwork ratio. */
  height?: number
  className?: string
  alt?: string
}

export function Logo({
  variant = 'default',
  height = 32,
  className,
  alt = 'Chiflow',
}: LogoProps) {
  const art = ARTWORK[variant]
  const width = Math.round((height * art.w) / art.h)

  // Scale the full square canvas so the artwork fills the clipping box.
  const scale = 1 / art.w
  const canvasSize = Math.round(width * scale)

  return (
    <span
      role="img"
      aria-label={alt}
      className={cn('relative block shrink-0 overflow-hidden', className)}
      style={{ width, height }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SOURCES[variant]}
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
