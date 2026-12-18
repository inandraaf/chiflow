import type { IngestTarget } from '@prisma/client'

function formatIDR(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export interface SummaryPreviewInput {
  target: IngestTarget
  amount_idr?: number | null
  category?: string | null
  notes?: string | null
  description?: string | null
  occurred_at?: string | null
}

/**
 * Builds a short human-readable preview shown on the Discord confirmation card.
 */
export function buildSummaryPreview(input: SummaryPreviewInput): string {
  const amount =
    typeof input.amount_idr === 'number' ? formatIDR(input.amount_idr) : '—'
  const label =
    input.target === 'chiflow_income'
      ? 'Pemasukan'
      : input.target === 'chiflow_pay_bill'
        ? 'Bayar Tagihan'
        : 'Pengeluaran'
  const category = input.category ? ` • ${input.category}` : ''
  const note = input.notes || input.description
  const notePart = note ? ` • ${note}` : ''
  return `${label}: ${amount}${category}${notePart}`
}
