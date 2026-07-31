import type { Metadata } from 'next'
import { createClient } from '@/utils/SupabaseServer'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { PackageIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import SearchBar from '@/components/Products/SearchBar';
import ProductCardView from '@/components/Products/ProductCardView';

export const metadata: Metadata = {
  title: 'Products | Sellers Club',
  description: 'Manage all your digital products, update pricing, and toggle product live status on Sellers Club.',
}

export const dynamic = 'force-dynamic'

interface ProductsPageProps {
  searchParams: Promise<{ q?: string; view?: string }>;
}

export default async function ProductsPage(props: ProductsPageProps) {
  const searchParams = await props.searchParams;
  const view = searchParams?.view || "grid";
  const searchQuery = searchParams?.q || "";

  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    redirect('/login')
  }

  let query = supabase
    .from('products')
    .select('*')
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false });

  if (searchQuery) {
    query = query.textSearch('fts', searchQuery, { type: 'websearch' });
  }

  const { data: products, error: productsError } = await query;

  if (productsError) {
    console.error('Failed to load products:', productsError)
  }

  return (
    <div className="font-general text-gray-900">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-8">

        <SearchBar />

        {/* Products Display */}
        <section className="rounded-xl overflow-hidden">
          {(!products || products.length === 0) ? (
            // EMPTY STATE
            <div className="text-center py-14 px-4 bg-gray-100/60 border-2 border-dashed border-gray-300 rounded-xl">
              <div className="mx-auto flex items-center justify-center mb-4 text-gray-400">
                <HugeiconsIcon icon={PackageIcon} size={60} />
              </div>
              <h3 className="font-general text-md font-semibold text-gray-900 mb-1">
                No products found
              </h3>
              <p className="text-gray-500 text-sm font-general font-medium mb-6 max-w-xs mx-auto">
                {searchQuery 
                  ? "We couldn't find any products matching your search." 
                  : "You haven't uploaded any digital assets yet."}
              </p>
              {!searchQuery && (
                <Link
                  href="/dashboard/products/new"
                  className="flex flex-row items-center gap-1 w-max mx-auto font-medium text-sm text-white bg-zinc-800 rounded-md px-3 py-1.5"
                >
                  <HugeiconsIcon icon={PlusSignIcon} size={18} strokeWidth={2} />
                  Create First Product
                </Link>
              )}
            </div>
          ) : (
            // POPULATED STATE (Grid or List View)
            <div className={`
              ${view === "grid" 
                ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" 
                : "flex flex-col gap-3"}
            `}>
              {products.map((product) => (
                <ProductCardView 
                    key={product.id} 
                    product={product} 
                    view={view} 
                />
              ))}
            </div>
          )}
        </section>
        
        <Link
          href="/dashboard/products/new"
          className="fixed bottom-20 sm:bottom-4 right-4 bg-zinc-800 text-white rounded-xl p-3"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={18} strokeWidth={2} />
        </Link>
      </main>
    </div>
  )
}