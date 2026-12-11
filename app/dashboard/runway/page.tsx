import { getRunwaySummary, getRunwaySnapshots } from '@/app/actions/runway'
import { PageHeader } from '@/components/ui/feedback'
import { RunwayClient } from './runway-client'

export const dynamic = 'force-dynamic'

export default async function RunwayPage() {
  const [summary, snapshots] = await Promise.all([
    getRunwaySummary(),
    getRunwaySnapshots(12),
  ])

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Runway"
        description="Berapa lama dana Anda bertahan dengan pola pengeluaran saat ini."
      />
      <RunwayClient
        summary={summary}
        snapshots={snapshots.map((s) => ({
          id: s.id,
          date: s.date.toISOString(),
          totalBalance: Number(s.totalBalance),
          monthlyBurn: Number(s.monthlyBurn),
          runwayDays: s.runwayDays,
        }))}
      />
    </div>
  )
}
