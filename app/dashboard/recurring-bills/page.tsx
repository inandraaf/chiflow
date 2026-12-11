import { getRecurringBills } from '@/app/actions/recurring-bill'
import { getCategories } from '@/app/actions/category'
import { getAccounts } from '@/app/actions/account'
import { PageHeader } from '@/components/ui/feedback'
import { RecurringBillsClient } from './recurring-bills-client'

export const dynamic = 'force-dynamic'

export default async function RecurringBillsPage() {
  const [bills, categories, accounts] = await Promise.all([
    getRecurringBills(),
    getCategories(),
    getAccounts(),
  ])

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Tagihan berulang"
        description="Langganan dan tagihan rutin yang memengaruhi runway Anda."
      />
      <RecurringBillsClient
        bills={bills.map((b) => ({
          id: b.id,
          name: b.name,
          amount: Number(b.amount),
          dayOfMonth: b.dayOfMonth,
          nextDueAt: b.nextDueAt.toISOString(),
          isActive: b.isActive,
          categoryName: b.category.name,
          lastPaidAt: b.lastPaidAt ? b.lastPaidAt.toISOString() : null,
        }))}
        categories={categories
          .filter((c) => c.type === 'EXPENSE')
          .map((c) => ({ id: c.id, name: c.name }))}
        accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
      />
    </div>
  )
}
