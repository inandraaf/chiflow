import { z } from 'zod'

export const ingestSourceEnum = z.enum([
  'discord',
  'velopulse',
  'web',
  'auto_scheduler',
])

export const ingestTargetEnum = z.enum([
  'chiflow_expense',
  'chiflow_income',
  'chiflow_pay_bill',
])

export const isoDateString = z
  .string()
  .min(1, 'Tanggal wajib diisi')
  .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Tanggal tidak valid')

/**
 * Payload hasil ekstraksi AI/Vision (Discord) atau input manual.
 * `.passthrough()` menjaga field tambahan hasil ekstraksi tetap tersimpan.
 */
export const parsedPayloadSchema = z
  .object({
    amount_idr: z
      .number({ invalid_type_error: 'amount_idr tidak valid' })
      .finite('amount_idr tidak valid')
      .positive('amount_idr harus lebih dari 0'),
    category: z.string().trim().min(1).optional().nullable(),
    category_id: z.string().trim().min(1).optional().nullable(),
    account_id: z.string().trim().min(1).optional().nullable(),
    occurred_at: isoDateString.optional().nullable(),
    notes: z.string().trim().max(500).optional().nullable(),
    description: z.string().trim().max(500).optional().nullable(),
    recurring_bill_id: z.string().trim().min(1).optional().nullable(),
    user_id: z.string().trim().min(1).optional().nullable(),
    user_email: z.string().trim().email().optional().nullable(),
    discord_user_id: z.string().trim().min(1).optional().nullable(),
  })
  .passthrough()

export const parsedPayloadPatchSchema = z
  .object({
    amount_idr: z
      .number({ invalid_type_error: 'amount_idr tidak valid' })
      .finite('amount_idr tidak valid')
      .positive('amount_idr harus lebih dari 0')
      .optional(),
    category: z.string().trim().min(1).optional().nullable(),
    category_id: z.string().trim().min(1).optional().nullable(),
    account_id: z.string().trim().min(1).optional().nullable(),
    occurred_at: isoDateString.optional().nullable(),
    notes: z.string().trim().max(500).optional().nullable(),
    description: z.string().trim().max(500).optional().nullable(),
    recurring_bill_id: z.string().trim().min(1).optional().nullable(),
  })
  .passthrough()

export const draftCreateSchema = z.object({
  idempotency_key: z.string().trim().min(1, 'idempotency_key wajib diisi'),
  source: ingestSourceEnum.default('discord'),
  target: ingestTargetEnum,
  parsed_payload: parsedPayloadSchema,
  raw_input: z.string().optional().nullable(),
  discord_channel_id: z.string().optional().nullable(),
  discord_message_id: z.string().optional().nullable(),
  user_id: z.string().trim().min(1).optional().nullable(),
  user_email: z.string().trim().email().optional().nullable(),
  discord_user_id: z.string().trim().min(1).optional().nullable(),
})

export const draftPatchSchema = z.object({
  parsed_payload: parsedPayloadPatchSchema,
  raw_input: z.string().optional().nullable(),
})

export const ingestSchema = z.object({
  idempotency_key: z.string().trim().min(1, 'idempotency_key wajib diisi'),
  source: ingestSourceEnum.default('velopulse'),
  type: z.enum(['expense', 'income']).default('expense'),
  amount_idr: z
    .number({ invalid_type_error: 'amount_idr tidak valid' })
    .finite('amount_idr tidak valid')
    .positive('amount_idr harus lebih dari 0'),
  category: z.string().trim().min(1, 'category wajib diisi'),
  account_id: z.string().trim().min(1).optional().nullable(),
  occurred_at: isoDateString,
  notes: z.string().trim().max(500).optional().nullable(),
  user_id: z.string().trim().min(1).optional().nullable(),
  user_email: z.string().trim().email().optional().nullable(),
  discord_user_id: z.string().trim().min(1).optional().nullable(),
})

export type DraftCreateInput = z.infer<typeof draftCreateSchema>
export type DraftPatchInput = z.infer<typeof draftPatchSchema>
export type IngestInput = z.infer<typeof ingestSchema>
export type ParsedPayload = z.infer<typeof parsedPayloadSchema>
