import { getAccounts } from '@/app/actions/account'
import { PageHeader } from '@/components/ui/feedback'
import { AccountsClient } from './accounts-client'

export const dynamic = 'force-dynamic'

export default async function AccountsPage() {
  const accounts = await getAccounts()

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Akun"
        description="Rekening, e-wallet, dan uang tunai yang Anda pantau."
      />
      <AccountsClient
        accounts={accounts.map((a) => ({
          id: a.id,
          name: a.name,
          type: a.type,
          balance: Number(a.balance),
          currency: a.currency,
          isExcludedFromRunway: a.isExcludedFromRunway,
          transactionCount: a._count.transactions,
        }))}
      />
    </div>
  )
}
