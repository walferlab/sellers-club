import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/utils/SupabaseServer'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  PackageIcon,
  Analytics01Icon,
  MoneyBag02Icon,
  PlusSignIcon,
  BankIcon,
  ShoppingCart02Icon,
  ViewIcon,
  FlashIcon,
  ArrowRight01Icon,
  MoneyReceive01Icon,
} from '@hugeicons/core-free-icons'

export const metadata: Metadata = {
  title: 'Dashboard | Sellers Club',
  description: 'Your Sellers Club seller dashboard — overview of products, earnings, and wallet.',
}

export const dynamic = 'force-dynamic'

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmtCurrency = (n: number) =>
  n >= 1_000_000 ? `₹${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000   ? `₹${(n / 1_000).toFixed(1)}K`
  : `₹${n}`

const fmtNum = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000   ? `${(n / 1_000).toFixed(1)}K`
  : `${n}`

// ── Sub-components ────────────────────────────────────────────────────────────

function HeroStat({
  label,
  value,
  icon,
  dark = false,
}: {
  label: string
  value: string
  icon: any
  dark?: boolean
}) {
  return (
    <div
      className={`flex flex-col gap-3 p-5 rounded-2xl ${
        dark ? 'bg-gray-800' : 'bg-gray-100'
      }`}
    >
      <div className="flex items-center justify-between">
        <p className={`text-xs font-general font-medium uppercase tracking-wide ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
          {label}
        </p>
        <HugeiconsIcon
          icon={icon}
          size={18}
          strokeWidth={1.5}
          className={dark ? 'text-gray-400' : 'text-gray-500'}
        />
      </div>
      <p className={`text-3xl font-general font-semibold ${dark ? 'text-gray-100' : 'text-gray-900'}`}>
        {value}
      </p>
    </div>
  )
}

function RecentProductRow({ product }: { product: any }) {
  const thumb =
    Array.isArray(product.image_urls) && product.image_urls.length > 0
      ? product.image_urls[0]
      : null

  return (
    <Link
      href={`/dashboard/products/${product.id}/edit`}
      className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 rounded-xl px-2 -mx-2 transition-colors group"
    >
      {/* thumbnail */}
      <div className="w-10 h-10 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden">
        {thumb ? (
          <Image
            src={thumb}
            alt={product.name}
            width={40}
            height={40}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <HugeiconsIcon icon={PackageIcon} size={18} className="text-gray-400" />
          </div>
        )}
      </div>

      {/* name + price */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-general font-semibold text-gray-800 truncate">{product.name}</p>
        <p className="text-xs font-general font-medium text-gray-500">
          {product.is_live ? (
            <span className="text-green-600">● Live</span>
          ) : (
            <span className="text-gray-400">● Draft</span>
          )}
        </p>
      </div>

      {/* price */}
      <p className="text-sm font-general font-semibold text-gray-900 flex-shrink-0">
        ₹{Number(product.price).toLocaleString('en-IN')}
      </p>

      <HugeiconsIcon
        icon={ArrowRight01Icon}
        size={16}
        className="text-gray-300 group-hover:text-gray-500 transition-colors flex-shrink-0"
      />
    </Link>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch seller metrics
  const { data: metrics } = user
    ? await supabase
        .from('seller_metrics')
        .select('total_views, total_products, total_sales_count, earnings_last_30_days')
        .eq('seller_id', user.id)
        .maybeSingle()
    : { data: null }

  // Fetch wallet
  const { data: wallet } = user
    ? await supabase
        .from('wallets')
        .select('available_to_withdraw, total_withdrawn')
        .eq('seller_id', user.id)
        .maybeSingle()
    : { data: null }

  // Fetch 5 most recent products
  const { data: recentProducts } = user
    ? await supabase
        .from('products')
        .select('id, name, price, is_live, image_urls, created_at')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5)
    : { data: null }

  // Fetch 3 most recent withdrawal requests
  const { data: recentWithdrawals } = user
    ? await supabase
        .from('withdrawal_requests')
        .select('id, amount, status, created_at')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3)
    : { data: null }

  const balance = Number(wallet?.available_to_withdraw ?? 0)
  const totalWithdrawn = Number(wallet?.total_withdrawn ?? 0)

  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const STATUS_COLOR: Record<string, string> = {
    completed:  'text-green-600',
    pending:    'text-yellow-600',
    processing: 'text-blue-600',
    rejected:   'text-red-500',
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-general">

      {/* ── Greeting ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl text-gray-900 font-semibold">{greeting}!</h1>
          <p className="text-sm text-gray-500 font-medium mt-0.5">
            Here&apos;s an overview of your store.
          </p>
        </div>
        <Link
          href="/dashboard/products/new"
          className="flex items-center gap-2 w-max bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2} />
          New Product
        </Link>
      </div>

      {/* ── Hero stats ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <HeroStat
          label="Last 30 days"
          value={fmtCurrency(metrics?.earnings_last_30_days ?? 0)}
          icon={MoneyBag02Icon}
        />
        <HeroStat
          label="Total Sales"
          value={fmtNum(metrics?.total_sales_count ?? 0)}
          icon={ShoppingCart02Icon}
        />
        <HeroStat
          label="Total Views"
          value={fmtNum(metrics?.total_views ?? 0)}
          icon={ViewIcon}
        />
        <HeroStat
          label="Wallet Balance"
          value={fmtCurrency(balance)}
          icon={BankIcon}
          dark
        />
      </div>

      {/* ── Body: two columns ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left: recent products (2/3 width) */}
        <div className="lg:col-span-2 bg-gray-100 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-800">Recent Products</p>
            <Link
              href="/dashboard/products"
              className="text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors flex items-center gap-1"
            >
              View all <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
            </Link>
          </div>

          {!recentProducts || recentProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gray-200 flex items-center justify-center">
                <HugeiconsIcon icon={PackageIcon} size={22} className="text-gray-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700">No products yet</p>
                <p className="text-xs text-gray-400 font-medium mt-0.5">Upload your first digital asset to get started.</p>
              </div>
              <Link
                href="/dashboard/products/new"
                className="mt-1 text-xs font-medium bg-zinc-800 text-white px-4 py-2 rounded-xl hover:bg-zinc-700 transition-colors"
              >
                Create Product
              </Link>
            </div>
          ) : (
            <div>
              {recentProducts.map((p) => (
                <RecentProductRow key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>

        {/* Right: wallet + quick actions (1/3 width) */}
        <div className="flex flex-col gap-4">

          {/* Wallet card */}
          <div className="bg-gray-800 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Wallet</p>
              <HugeiconsIcon icon={BankIcon} size={18} strokeWidth={1.5} className="text-gray-500" />
            </div>

            <div>
              <p className="text-xs text-gray-500 font-medium">Available</p>
              <p className="text-2xl font-semibold text-gray-100">{fmtCurrency(balance)}</p>
            </div>

            <div className="pt-1 border-t border-gray-700 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 font-medium">Total withdrawn</p>
                <p className="text-sm font-semibold text-gray-300">{fmtCurrency(totalWithdrawn)}</p>
              </div>
              <Link
                href="/dashboard/payments"
                className="flex items-center gap-1.5 text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-200 px-3 py-1.5 rounded-lg transition-colors"
              >
                <HugeiconsIcon icon={MoneyReceive01Icon} size={14} />
                Withdraw
              </Link>
            </div>

            {/* Recent withdrawals */}
            {recentWithdrawals && recentWithdrawals.length > 0 && (
              <div className="flex flex-col gap-2 pt-1">
                {recentWithdrawals.map((w) => (
                  <div key={w.id} className="flex items-center justify-between">
                    <p className="text-xs text-gray-500 font-medium">
                      {new Date(w.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </p>
                    <p className="text-xs font-semibold text-gray-300">₹{Number(w.amount).toLocaleString('en-IN')}</p>
                    <span className={`text-[11px] font-semibold capitalize ${STATUS_COLOR[w.status] ?? 'text-gray-400'}`}>
                      {w.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick links */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: '/dashboard/products', icon: PackageIcon, label: 'Products' },
              { href: '/dashboard/analytics', icon: Analytics01Icon, label: 'Analytics' },
              { href: '/dashboard/payments', icon: MoneyBag02Icon, label: 'Payments' },
              { href: '/dashboard/products/new', icon: PlusSignIcon, label: 'Add New' },
            ].map(({ href, icon, label }) => (
              <Link
                key={label}
                href={href}
                className="flex flex-col items-center justify-center gap-2 py-4 bg-gray-100 hover:bg-gray-200 rounded-2xl transition-all duration-150 hover:scale-[1.03] text-center"
              >
                <HugeiconsIcon icon={icon} size={20} strokeWidth={1.5} className="text-gray-600" />
                <p className="text-xs font-general font-semibold text-gray-700">{label}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── Products summary strip ────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Products', value: fmtNum(metrics?.total_products ?? 0), icon: PackageIcon },
          { label: 'Live Products',  value: '—', icon: FlashIcon },
          { label: 'Total Views',    value: fmtNum(metrics?.total_views ?? 0), icon: ViewIcon },
        ].map(({ label, value, icon }) => (
          <div key={label} className="flex items-center gap-3 bg-gray-100 rounded-xl p-4">
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0">
              <HugeiconsIcon icon={icon} size={18} strokeWidth={1.5} className="text-gray-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{label}</p>
              <p className="text-lg font-semibold text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

    </main>
  )
}