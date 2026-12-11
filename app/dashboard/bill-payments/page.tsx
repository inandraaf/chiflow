import { getBillPayments } from '@/app/actions/bill-payment'
import { PageHeader } from '@/components/ui/feedback'
import { BillPaymentsClient } from './bill-payments-client'

export const dynamic = 'force-dynamic'

export default async function BillPaymentsPage() {
  const payments = await getBillPayments()

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Pembayaran tagihan"
        description="Riwayat pembayaran tagihan berulang beserta akun sumbernya."
      />
      <BillPaymentsClient
        payments={payments.map((p) => ({
          id: p.id,
          billName: p.recurringBill.name,
          categoryName: p.recurringBill.category.name,
          accountName: p.transaction.account.name,
          amount: Number(p.amount),
          paidAt: p.paidAt.toISOString(),
        }))}
      />
    </div>
  )
}
