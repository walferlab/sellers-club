'use client'

import { Suspense, useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/utils/SupabaseClient'
import {
  Cancel01Icon,
  ShoppingCart01Icon,
  Wallet01Icon,
  ViewIcon,
  PackageIcon,
  Calendar01Icon,
  ImageNotFound01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

// Helper to safely extract the first image URL from jsonb
const getFirstImageUrl = (imageUrls) => {
  if (!imageUrls) return null
  if (Array.isArray(imageUrls) && imageUrls.length > 0) {
    return imageUrls[0]
  }
  if (typeof imageUrls === 'string') {
    try {
      const parsed = JSON.parse(imageUrls)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed[0]
    } catch (e) {
      // ignore JSON parse error
    }
  }
  return null
}

// Helper to format currency
const formatCurrency = (amount) => {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num)
}

// Helper to format date
const formatDate = (dateString) => {
  if (!dateString) return ''
  try {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch (e) {
    return dateString
  }
}

// Statuses that should NOT count toward earnings
const NON_EARNING_STATUSES = new Set(['failed', 'refunded', 'cancelled', 'canceled', 'pending'])

function StatRow({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0 last:pb-0">
      <div className="flex items-center gap-2 text-gray-500">
        <HugeiconsIcon icon={icon} size={16} strokeWidth={1.5} />
        <span className="text-[13px] font-medium">{label}</span>
      </div>
      <span className="text-[14px] font-medium text-gray-900 tabular-nums">{value}</span>
    </div>
  )
}

function ProductInfoModal({ productIdProp, onCloseProp }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const urlProductId = searchParams
    ? searchParams.get('info') || searchParams.get('productId') || searchParams.get('id')
    : null

  const activeProductId = productIdProp || urlProductId

  const [product, setProduct] = useState(null)
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    if (!activeProductId) {
      setProduct(null)
      setSales([])
      return
    }

    let isMounted = true
    const fetchProductAndSales = async () => {
      setLoading(true)
      setError(null)
      setImageFailed(false)
      const supabase = createClient()

      try {
        // 1. Fetch product details
        const { data: productData, error: productErr } = await supabase
          .from('products')
          .select('id, title, price, discount, is_live, views, image_urls, category, created_at, description, properties')
          .eq('id', activeProductId)
          .single()

        if (productErr || !productData) {
          throw new Error(productErr?.message || 'Product not found')
        }

        // 2. Fetch sales for this product (user_id removed to match schema)
        const { data: salesData, error: salesErr } = await supabase
          .from('sales')
          .select('id, amount_paid, status, created_at')
          .eq('product_id', activeProductId)

        if (salesErr) {
          console.error('Failed to load sales:', salesErr.message)
        }

        if (isMounted) {
          setProduct(productData)
          setSales(salesData || [])
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load product details')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchProductAndSales()

    return () => {
      isMounted = false
    }
  }, [activeProductId])

  // Handle ESC key press to close
  useEffect(() => {
    if (!activeProductId) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProductId])

  const handleClose = () => {
    if (onCloseProp) {
      onCloseProp()
    } else {
      router.push('/dashboard/products', { scroll: false })
    }
  }

  if (!activeProductId) return null

  // Calculate statistics
  const viewsCount = product?.views || 0
  const salesCount = sales.length
  const totalEarnings = sales.reduce((acc, item) => {
    const status = (item.status || '').toLowerCase()
    if (NON_EARNING_STATUSES.has(status)) return acc
    return acc + (Number(item.amount_paid) || 0)
  }, 0)
  
  const firstImageUrl = product ? getFirstImageUrl(product.image_urls) : null
  const showImage = firstImageUrl && !imageFailed

  // Pricing math based on the latest schema
  const isDiscounted = product?.discount > 0
  const finalPrice = isDiscounted 
    ? product.price * (1 - product.discount / 100) 
    : product?.price

  // Parse properties if any
  let parsedProperties = null
  if (product?.properties) {
    if (typeof product.properties === 'object') {
      parsedProperties = product.properties
    } else if (typeof product.properties === 'string') {
      try {
        parsedProperties = JSON.parse(product.properties)
      } catch (e) {}
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center font-general p-4" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-black/20 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      />

      {/* Modal / Drawer Container */}
      <div className="relative z-50 w-full max-w-lg max-h-[90vh] overflow-y-auto scrollbar-none rounded-2xl bg-white border border-gray-200 shadow-xl transition-all animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 border-b border-gray-100 bg-white/95 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="text-[15px] font-medium text-gray-900 tracking-tight">
              Product details
            </span>
            {product && (
              product.is_live ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100/50 leading-none">
                  <span className="w-1 h-1 rounded-full bg-emerald-500" />
                  Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-gray-100 text-gray-600 border border-gray-200/50 leading-none">
                  <span className="w-1 h-1 rounded-full bg-gray-400" />
                  Draft
                </span>
              )
            )}
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-900 transition-colors cursor-pointer"
            aria-label="Close product details"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-5">
          {loading ? (
            /* Loading State */
            <div className="py-16 flex justify-center">
              <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
            </div>
          ) : error ? (
            /* Error State */
            <div className="py-12 text-center">
              <p className="text-[14px] font-medium text-red-600 mb-3">{error}</p>
              <button
                onClick={handleClose}
                className="px-4 py-2 text-[13px] font-medium bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-gray-700 transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          ) : product ? (
            <div className="space-y-6">
              
              {/* Image & Stats Layout */}
              <div className="flex flex-col sm:flex-row gap-5">
                {/* Thumbnail */}
                <div className="relative w-full sm:w-[200px] aspect-[4/3] rounded-xl bg-gray-50 border border-gray-100 flex-shrink-0 overflow-hidden">
                  {showImage ? (
                    <Image
                      key={firstImageUrl}
                      src={firstImageUrl}
                      alt={product.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 200px"
                      className="object-cover"
                      onError={() => setImageFailed(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-gray-400 h-full w-full">
                      <HugeiconsIcon icon={imageFailed ? ImageNotFound01Icon : PackageIcon} size={20} strokeWidth={1.5} />
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="flex-1 flex flex-col justify-center">
                  <StatRow icon={ViewIcon} label="Total Views" value={viewsCount.toLocaleString()} />
                  <StatRow icon={ShoppingCart01Icon} label="Total Sales" value={salesCount.toLocaleString()} />
                  <StatRow icon={Wallet01Icon} label="Net Earnings" value={formatCurrency(totalEarnings)} />
                </div>
              </div>

              {/* Basic Info */}
              <div>
                <h3 className="text-[16px] font-medium text-gray-900 leading-snug">
                  {product.title}
                </h3>
                
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-medium text-gray-900">
                      {formatCurrency(finalPrice)}
                    </span>
                    {isDiscounted && (
                      <span className="text-[12px] font-medium text-gray-400 line-through mt-0.5">
                        {formatCurrency(product.price)}
                      </span>
                    )}
                  </div>
                  
                  <span className="text-gray-300">·</span>
                  
                  <span className="text-[13px] font-medium text-gray-500">
                    {product.category}
                  </span>

                  {product.created_at && (
                    <>
                      <span className="text-gray-300">·</span>
                      <span className="inline-flex items-center gap-1 text-[13px] text-gray-500 font-medium">
                        <HugeiconsIcon icon={Calendar01Icon} size={14} />
                        {formatDate(product.created_at)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Description */}
              <div>
                <p className="text-[13px] font-medium text-gray-500 mb-1.5">Description</p>
                <div className="text-[14px] text-gray-800 leading-relaxed whitespace-pre-wrap font-medium">
                  {product.description || 'No description provided.'}
                </div>
              </div>

              {/* Properties Matrix */}
              {parsedProperties && Object.keys(parsedProperties).length > 0 && (
                <div>
                  <p className="text-[13px] font-medium text-gray-500 mb-2">Properties</p>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(parsedProperties).map(([key, value]) => (
                      <div
                        key={key}
                        className="rounded-lg bg-gray-50 border border-gray-100 px-3 py-2 flex flex-col justify-center"
                      >
                        <p className="text-[11px] text-gray-500 font-medium truncate uppercase tracking-wider">{key}</p>
                        <p className="text-[13px] text-gray-900 font-medium truncate mt-0.5">
                          {String(value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default function ProductInfo(props) {
  return (
    <Suspense fallback={null}>
      <ProductInfoModal {...props} />
    </Suspense>
  )
}