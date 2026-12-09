import Link from 'next/link'
import Image from 'next/image'

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2">
            <Image src="/images/logo-chiflow.png" alt="Chiflow" width={32} height={32} />
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          </div>
          <p className="text-gray-600">Selamat datang di Chiflow</p>
          <Link
            href="/auth/login"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Keluar
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Balance</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">Rp 0</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Monthly Burn</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">Rp 0</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Runway</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">0 hari</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Menu Utama</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link href="/dashboard/accounts" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <h4 className="font-medium text-gray-900">Akun</h4>
              <p className="text-sm text-gray-500">Kelola akun keuangan</p>
            </Link>
            <Link href="/dashboard/transactions" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <h4 className="font-medium text-gray-900">Transaksi</h4>
              <p className="text-sm text-gray-500">Catat pemasukan dan pengeluaran</p>
            </Link>
            <Link href="/dashboard/categories" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <h4 className="font-medium text-gray-900">Kategori</h4>
              <p className="text-sm text-gray-500">Kelola kategori transaksi</p>
            </Link>
            <Link href="/dashboard/runway" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <h4 className="font-medium text-gray-900">Runway</h4>
              <p className="text-sm text-gray-500">Pantau sisa waktu operasional</p>
            </Link>
            <Link href="/dashboard/recurring-bills" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <h4 className="font-medium text-gray-900">Tagihan Berulang</h4>
              <p className="text-sm text-gray-500">Kelola tagihan berulang</p>
            </Link>
            <Link href="/dashboard/bill-payments" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <h4 className="font-medium text-gray-900">Pembayaran Tagihan</h4>
              <p className="text-sm text-gray-500">Riwayat pembayaran tagihan</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
