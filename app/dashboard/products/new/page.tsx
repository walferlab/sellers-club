import type { Metadata } from 'next'
import { createClient } from '@/utils/SupabaseServer'
import { redirect } from 'next/navigation'
import CreateProductForm from '@/components/Products/CreateProductForm'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft02Icon } from '@hugeicons/core-free-icons'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Add Product | Metricmart',
  description: 'Create and list a new digital product on Sellers Club with custom pricing and images.',
}


export default async function NewProductPage() {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen">
      <main className="max-w-3xl mx-auto px-4 py-4">
        <div className="flex flex-row gap-2 items-center mb-8">
          <Link href="/dashboard/products/" className="bg-gray-200 rounded-md text-gray-600 p-1">
            <HugeiconsIcon icon={ArrowLeft02Icon} size={18} />
          </Link>
          <p
            className="text-black/90 text-2xl font-general font-semibold"
          >
            Add Product
          </p>
        </div>
        <CreateProductForm />
      </main>
    </div>
  )
}
