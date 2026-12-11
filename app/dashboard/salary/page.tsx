import { getSalary } from '@/app/actions/runway'
import { PageHeader } from '@/components/ui/feedback'
import { SalaryClient } from './salary-client'

export const dynamic = 'force-dynamic'

export default async function SalaryPage() {
  const salary = await getSalary()

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Gaji"
        description="Sumber pemasukan utama Anda setiap bulan."
      />
      <SalaryClient
        salary={
          salary
            ? { amount: Number(salary.amount), payDay: salary.payDay }
            : null
        }
      />
    </div>
  )
}
