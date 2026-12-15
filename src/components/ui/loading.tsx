'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/feedback'

export function LoadingOverlay({
  className,
  label = 'Memuat data…',
}: {
  className?: string
  label?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2.5 py-20 text-[13px] text-ink-3',
        className
      )}
    >
      <Spinner />
      <span>{label}</span>
    </div>
  )
}

export function SkeletonLine({
  className,
  width = '100%',
  height = '1em',
}: {
  className?: string
  width?: string | number
  height?: string | number
}) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-surface-2 dark:bg-rail-2',
        className
      )}
      style={{ width, height }}
    />
  )
}

export function SkeletonCircle({
  className,
  size = '2.5rem',
}: {
  className?: string
  size?: string | number
}) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-full bg-surface-2 dark:bg-rail-2',
        className
      )}
      style={{ width: size, height: size }}
    />
  )
}

export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLine
          key={i}
          width={i === lines - 1 ? '60%' : '100%'}
          height='0.875rem'
        />
      ))}
    </div>
  )
}
