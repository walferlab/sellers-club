"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { createClient } from "@/utils/SupabaseClient";
import ProductActionMenu from "@/components/Products/ProductActionMenu";

// ─── Types ───────────────────────────────────────────────────────────────────

type Product = {
  id: string;
  title: string;
  price: number;
  discount: number;
  is_live: boolean;
  created_at: string;
  image_urls: string[] | null;
  category: string | null;
  seller_id: string | null;
};

type ProductCardProps = {
  productId?: string;
  initialData?: Product; // Optional: bypass fetch if parent already has the data
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number, discount: number) {
  const discounted = discount > 0 ? price * (1 - discount / 100) : price;
  return `₹${discounted.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProductCardSkeleton() {
  return (
    <div className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 bg-white shadow-sm">
      <div className="w-14 h-14 rounded-lg bg-gray-100 flex-shrink-0 animate-pulse" />
      <div className="flex-1 space-y-2.5">
        <div className="h-3.5 bg-gray-100 rounded-md w-2/3 animate-pulse" />
        <div className="flex gap-2">
          <div className="h-3.5 w-12 bg-gray-100 rounded-md animate-pulse" />
          <div className="h-3.5 w-16 bg-gray-100 rounded-md animate-pulse" />
        </div>
      </div>
      <div className="w-8 h-8 rounded-lg bg-gray-100 flex-shrink-0 animate-pulse" />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProductCard({ productId, initialData }: ProductCardProps) {
  const [product, setProduct] = useState<Product | null>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) return;
    
    if (!productId) {
      setLoading(false);
      setError("No product ID provided.");
      return;
    }

    const abortController = new AbortController();

    async function fetchProduct() {
      setLoading(true);
      setError(null);

      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      
      if (abortController.signal.aborted) return;

      if (userError || !userData.user) {
        setError("Not authenticated.");
        setLoading(false);
        return;
      }

      const { data, error: productError } = await supabase
        .from("products")
        .select("id, title, price, discount, is_live, created_at, image_urls, category, seller_id")
        .eq("id", productId)
        .eq("seller_id", userData.user.id)
        .single();

      if (abortController.signal.aborted) return;

      if (productError || !data) {
        setError("Product not found.");
        setLoading(false);
        return;
      }

      // Safely parse image_urls
      let imageUrls: string[] | null = null;
      if (data.image_urls) {
        if (Array.isArray(data.image_urls)) {
          imageUrls = data.image_urls as string[];
        } else if (typeof data.image_urls === "string") {
          try { imageUrls = JSON.parse(data.image_urls); } catch { imageUrls = null; }
        }
      }

      setProduct({ ...data, image_urls: imageUrls });
      setLoading(false);
    }

    fetchProduct();
    return () => abortController.abort();
  }, [productId, initialData]);

  if (loading) return <ProductCardSkeleton />;

  if (error || !product) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl border border-red-100 bg-red-50/50">
        <p className="text-[13px] text-red-600 font-medium px-2">{error ?? "Product unavailable."}</p>
      </div>
    );
  }

  const thumbnail = product.image_urls?.[0] ?? null;
  const isDiscounted = product.discount > 0;

  return (
    <div
      id={`product-card-${product.id}`}
      className="group flex items-center gap-4 p-3 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm transition-all duration-200 font-general"
    >
      {/* Thumbnail */}
      <div className="relative w-14 h-14 rounded-lg bg-gray-50 border border-gray-100 flex-shrink-0 overflow-hidden">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt={product.title}
            fill
            sizes="56px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
        )}
      </div>

      {/* Info Container */}
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
        
        {/* Title */}
        <p className="text-[14px] text-gray-900 font-medium truncate leading-none">
          {product.title}
        </p>

        {/* Badges & Price Row */}
        <div className="flex items-center gap-2.5">
          {/* Status Badge */}
          {product.is_live ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100/50 leading-none">
              <span className="w-1 h-1 rounded-full bg-emerald-500" />
              Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-gray-100 text-gray-600 border border-gray-200/50 leading-none">
              <span className="w-1 h-1 rounded-full bg-gray-400" />
              Draft
            </span>
          )}

          {/* Divider */}
          <div className="w-px h-3 bg-gray-200" />

          {/* Pricing */}
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-medium text-gray-900 leading-none">
              {formatPrice(product.price, product.discount)}
            </span>
            {isDiscounted && (
              <span className="text-[12px] font-medium text-gray-400 line-through leading-none mt-0.5">
                ₹{product.price.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>

      </div>

      {/* Right Action Menu & Date */}
      <div className="flex flex-col items-end justify-between h-14 pl-2">
        <ProductActionMenu productId={product.id} />
        <span className="text-[11px] text-gray-400 font-medium tracking-wide">
          {formatDate(product.created_at)}
        </span>
      </div>
    </div>
  );
}