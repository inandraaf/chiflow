import { getTransactions } from '@/app/actions/transaction'
import { getAccounts } from '@/app/actions/account'
import { getCategories } from '@/app/actions/category'
import { PageHeader } from '@/components/ui/feedback'
import { TransactionsClient } from './transactions-client'

export const dynamic = 'force-dynamic'

export default async function TransactionsPage() {
  const [transactions, accounts, categories] = await Promise.all([
    getTransactions({ limit: 100 }),
    getAccounts(),
    getCategories(),
  ])

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Transaksi"
        description="Riwayat pemasukan dan pengeluaran dari semua akun."
      />
      <TransactionsClient
        transactions={transactions.map((t) => ({
          id: t.id,
          amount: Number(t.amount),
          type: t.type,
          description: t.description,
          transactionDate: t.transactionDate.toISOString(),
          accountName: t.account.name,
          categoryName: t.category?.name ?? null,
        }))}
        accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          type: c.type,
        }))}
      />
    </div>
  )
}
