'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { getBillPayments, deleteBillPayment } from '../../actions/bill-payment'

interface BillPayment {
  id: string
  amount: number
  paidAt: string
  recurringBill: {
    name: string
    category: { name: string } | null
  }
  transaction: {
    id: string
    amount: number
    transactionDate: string
  }
}

export default function BillPaymentsPage() {
  const { data: session, status } = useSession()
  const [payments, setPayments] = useState<BillPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const userId = (session?.user as any)?.id

  useEffect(() => {
    if (userId) {
      loadPayments()
    }
  }, [userId])

  async function loadPayments() {
    try {
      setLoading(true)
      const result = await getBillPayments(userId!)
      if (result.success) {
        setPayments((result as { success: boolean; billPayments: unknown }).billPayments as BillPayment[])
      } else {
        setError((result as { success: boolean; error?: string }).error || 'Gagal memuat pembayaran')
      }
    } catch {
      setError('Terjadi kesalahan server')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Yakin ingin menghapus pembayaran ini? Saldo akan dikembalikan ke akun.')) return

    try {
      const result = await deleteBillPayment(id, userId!)
      if (result.success) {
        await loadPayments()
      } else {
        setError(result.error || 'Gagal menghapus pembayaran')
      }
    } catch {
      setError('Terjadi kesalahan server')
    }
  }

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Silakan login</h2>
          <Link href="/auth/login" className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Masuk
          </Link>
        </div>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2">
            <Image src="/images/logo-chiflow-2.png" alt="Chiflow" width={28} height={28} />
            <h1 className="text-2xl font-bold text-gray-900">Pembayaran Tagihan</h1>
          </div>
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Kembali ke Dashboard
          </Link>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">
            {error}
          </div>
        )}

        <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Riwayat Pembayaran</h3>
            <span className="text-sm text-gray-500">{payments.length} pembayaran</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Belum ada pembayaran tagihan</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-3 text-sm font-medium text-gray-500">Tagihan</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Kategori</th>
                    <th className="pb-3 text-sm font-medium text-gray-500 text-right">Jumlah</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Tanggal Bayar</th>
                    <th className="pb-3 text-sm font-medium text-gray-500 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 text-sm text-gray-900">{payment.recurringBill.name}</td>
                      <td className="py-3 text-sm text-gray-600">
                        {payment.recurringBill.category?.name || 'Tanpa Kategori'}
                      </td>
                      <td className="py-3 text-sm text-right font-medium text-gray-900">
                        Rp {Number(payment.amount).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 text-sm text-gray-600">
                        {new Date(payment.paidAt).toLocaleDateString('id-ID')}
                      </td>
                      <td className="py-3 text-sm text-right">
                        <button
                          onClick={() => handleDelete(payment.id)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Batalkan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
