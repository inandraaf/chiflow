import { z } from 'zod'

/**
 * Accepts both full ISO datetimes and plain `YYYY-MM-DD` values coming from
 * native date inputs, normalising everything to a Date.
 */
export const dateInput = z
  .string()
  .min(1, 'Tanggal wajib diisi')
  .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Tanggal tidak valid')
  .transform((v) => new Date(v))

export const optionalDateInput = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? new Date(v) : null))
  .refine((v) => v === null || !Number.isNaN(v.getTime()), 'Tanggal tidak valid')

export const money = z
  .number({ invalid_type_error: 'Jumlah tidak valid' })
  .finite('Jumlah tidak valid')
  .positive('Jumlah harus lebih dari 0')

export const nonNegativeMoney = z
  .number({ invalid_type_error: 'Jumlah tidak valid' })
  .finite('Jumlah tidak valid')
  .nonnegative('Jumlah tidak boleh negatif')

export function firstError(error: z.ZodError) {
  return error.errors[0]?.message ?? 'Data tidak valid'
}
