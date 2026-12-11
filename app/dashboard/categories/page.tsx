import { getCategories } from '@/app/actions/category'
import { PageHeader } from '@/components/ui/feedback'
import { CategoriesClient } from './categories-client'

export const dynamic = 'force-dynamic'

export default async function CategoriesPage() {
  const categories = await getCategories()

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Kategori"
        description="Kelompokkan transaksi agar laporan lebih bermakna."
      />
      <CategoriesClient
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          type: c.type,
          transactionCount: c._count.transactions,
        }))}
      />
    </div>
  )
}
