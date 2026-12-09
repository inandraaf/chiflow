'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { createRecurringBill, getRecurringBills, deleteRecurringBill } from '../../actions/recurring-bill'

interface RecurringBill {
  id: string
  name: string
  amount: number
  dayOfMonth: number
  isActive: boolean
  nextDueAt: string
  lastPaidAt: string | null
  category: { name: string } | null
  payments: Array<{ paidAt: string; amount: number }>
}

export default function RecurringBillsPage() {
  const { data: session, status } = useSession()
  const [bills, setBills] = useState<RecurringBill[]>([])
  const [loading, setLoading] = useState(true)
  const [formLoading, setFormLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Form state
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [dayOfMonth, setDayOfMonth] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [isActive, setIsActive] = useState(true)

  const userId = (session?.user as any)?.id

  useEffect(() => {
    if (userId) {
      loadBills()
    }
  }, [userId])

  async function loadBills() {
    try {
      setLoading(true)
      const result = await getRecurringBills(userId!)
      if (result.success) {
        setBills((result as { success: boolean; recurringBills: unknown }).recurringBills as RecurringBill[])
      } else {
        setError((result as { success: boolean; error?: string }).error || 'Gagal memuat tagihan')
      }
    } catch {
      setError('Terjadi kesalahan server')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setFormLoading(true)

    if (!userId) {
      setError('Silakan login terlebih dahulu')
      setFormLoading(false)
      return
    }

    try {
      const result = await createRecurringBill({
        name,
        amount: parseFloat(amount),
        categoryId,
        dayOfMonth: parseInt(dayOfMonth),
        startDate,
        endDate: endDate || undefined,
        isActive,
        userId,
      })

      if (result.success) {
        setSuccess('Tagihan berhasil dibuat')
        setName('')
        setAmount('')
        setCategoryId('')
        setDayOfMonth('')
        setStartDate('')
        setEndDate('')
        setIsActive(true)
        await loadBills()
      } else {
        setError(result.error || 'Gagal membuat tagihan')
      }
    } catch {
      setError('Terjadi kesalahan server')
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Yakin ingin menghapus tagihan ini?')) return

    try {
      const result = await deleteRecurringBill(id, userId!)
      if (result.success) {
        await loadBills()
      } else {
        setError(result.error || 'Gagal menghapus tagihan')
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
            <h1 className="text-2xl font-bold text-gray-900">Tagihan Berulang</h1>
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

        {success && (
          <div className="mb-4 p-3 rounded bg-green-50 text-green-700 text-sm border border-green-100">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Tambah Tagihan */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tambah Tagihan</h3>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nama Tagihan</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="Contoh: Langganan Netflix"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah (Rp)</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="">Pilih kategori</option>
                    <option value="cat-1">Hidupan</option>
                    <option value="cat-2">Transportasi</option>
                    <option value="cat-3">Hiburan</option>
                    <option value="cat-4">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Jatuh Tempo (1-31)</label>
                  <input
                    type="number"
                    value={dayOfMonth}
                    onChange={(e) => setDayOfMonth(e.target.value)}
                    required
                    min="1"
                    max="31"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Berakhir (opsional)</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label className="text-sm text-gray-700">Aktif</label>
                </div>

                <button
                  type="submit"
                  disabled={formLoading}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {formLoading ? 'Menyimpan...' : 'Simpan Tagihan'}
                </button>
              </form>
            </div>
          </div>

          {/* Daftar Tagihan */}
          <div className="lg:col-span-2">
            <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Daftar Tagihan</h3>
                <span className="text-sm text-gray-500">{bills.length} tagihan</span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : bills.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>Belum ada tagihan berulang</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="pb-3 text-sm font-medium text-gray-500">Nama</th>
                        <th className="pb-3 text-sm font-medium text-gray-500 text-right">Jumlah</th>
                        <th className="pb-3 text-sm font-medium text-gray-500">Jatuh Tempo</th>
                        <th className="pb-3 text-sm font-medium text-gray-500">Status</th>
                        <th className="pb-3 text-sm font-medium text-gray-500 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bills.map((bill) => (
                        <tr key={bill.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 text-sm text-gray-900">{bill.name}</td>
                          <td className="py-3 text-sm text-right font-medium text-gray-900">
                            Rp {Number(bill.amount).toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 text-sm text-gray-600">
                            {new Date(bill.nextDueAt).toLocaleDateString('id-ID')}
                          </td>
                          <td className="py-3 text-sm">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                bill.isActive
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {bill.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="py-3 text-sm text-right">
                            <button
                              onClick={() => handleDelete(bill.id)}
                              className="text-red-600 hover:text-red-800 text-sm font-medium"
                            >
                              Hapus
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
      </div>
    </div>
  )
}
