"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/SupabaseClient";
import { 
  Last30DaysCard, 
  TotalSalesCard, 
  TotalViewsCard, 
  TotalProductsCard 
} from "@/modules/analytics/AnalyticsStats";
import ProductCard from "@/components/Products/ProductCard";
import { HugeiconsIcon } from "@hugeicons/react";
import { 
  PlusSignIcon, 
  Wallet02Icon, 
  ChartLineData02Icon, 
  Settings01Icon,
  ArrowRight01Icon
} from "@hugeicons/core-free-icons";

// ─── Recent Products Section ──────────────────────────────────────────────────

function RecentProducts() {
  const [productIds, setProductIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecentProducts() {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) { 
        setLoading(false); 
        return; 
      }

      const { data: products } = await supabase
        .from("products")
        .select("id")
        .eq("seller_id", userData.user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      setProductIds((products ?? []).map((p) => p.id));
      setLoading(false);
    }

    fetchRecentProducts();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-row overflow-x-hidden gap-4">
        {[...Array(3)].map((_, i) => (
          <div 
            key={i} 
            className="min-w-60 h-70 rounded-2xl bg-gray-100 animate-pulse border border-gray-200" 
          />
        ))}
      </div>
    );
  }

  if (productIds.length === 0) {
    return (
      <div className="bg-gray-100 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 border border-gray-200 border-dashed">
        <p className="text-sm text-gray-500 font-general font-medium text-center">
          You haven't added any products yet.
        </p>
        <Link 
          href="/dashboard/products/new" 
          className="px-4 py-2 bg-violet-700/90 text-sm text-white font-general font-medium cursor-pointer hover:bg-violet-700 rounded-lg transition-colors flex items-center gap-2"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} />
          Add Your First Product
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-row overflow-x-auto scrollbar-none gap-4 pb-4">
      {productIds.map((id) => (
        <div key={id} className="min-w-60">
          <ProductCard productId={id} />
        </div>
      ))}
    </div>
  );
}

// ─── Main Page Component ──────────────────────────────────────────────────────

const Page = () => {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({ 
    total_products: 0, 
    total_sales_count: 0, 
    total_views: 0,
    earnings_last_30_days: 0
  });

  useEffect(() => {
    async function fetchMetrics() {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) return;

      // Fetch the full row from our real-time metrics view
      const { data } = await supabase
        .from("seller_metrics")
        .select("*")
        .eq("seller_id", userData.user.id)
        .maybeSingle();

      if (data) {
        setMetrics(data);
      }
      setLoading(false);
    }
    
    fetchMetrics();
  }, []);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl text-gray-900 font-general font-bold tracking-tight">Overview</h1>
          <p className="text-sm text-gray-500 font-general font-medium mt-1">Here is what's happening with your store today.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Pass the explicitly fetched values into the dumb components */}
        <Last30DaysCard value={metrics.earnings_last_30_days} />
        <TotalProductsCard value={metrics.total_products} />
        <TotalSalesCard value={metrics.total_sales_count} />
        <TotalViewsCard value={metrics.total_views} />
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-lg text-gray-900 font-general font-bold tracking-tight">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          
          <Link href="/dashboard/products/new" className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200 hover:bg-gray-100 transition-colors group">
            <div className="p-2 bg-white rounded-lg shadow-sm group-hover:scale-105 transition-transform">
              <HugeiconsIcon icon={PlusSignIcon} size={20} className="text-violet-700" />
            </div>
            <p className="text-sm text-gray-800 font-general font-medium">Add Product</p>
          </Link>
          
          <Link href="/dashboard/payments" className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200 hover:bg-gray-100 transition-colors group">
            <div className="p-2 bg-white rounded-lg shadow-sm group-hover:scale-105 transition-transform">
              <HugeiconsIcon icon={Wallet02Icon} size={20} className="text-violet-700" />
            </div>
            <p className="text-sm text-gray-800 font-general font-medium">Payout Methods</p>
          </Link>
          
          <Link href="/dashboard/analytics" className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200 hover:bg-gray-100 transition-colors group">
            <div className="p-2 bg-white rounded-lg shadow-sm group-hover:scale-105 transition-transform">
              <HugeiconsIcon icon={ChartLineData02Icon} size={20} className="text-violet-700" />
            </div>
            <p className="text-sm text-gray-800 font-general font-medium">View Analytics</p>
          </Link>
          
          <Link href="/dashboard/settings" className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200 hover:bg-gray-100 transition-colors group">
            <div className="p-2 bg-white rounded-lg shadow-sm group-hover:scale-105 transition-transform">
              <HugeiconsIcon icon={Settings01Icon} size={20} className="text-violet-700" />
            </div>
            <p className="text-sm text-gray-800 font-general font-medium">Store Settings</p>
          </Link>
          
        </div>
      </div>

      {/* Recent Products */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg text-gray-900 font-general font-bold tracking-tight">Recent Products</h2>
          <Link href="/dashboard/products" className="text-sm text-violet-700 font-general font-medium hover:underline flex items-center gap-1">
            View all <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
          </Link>
        </div>
        <RecentProducts />
      </div>

      {/* Guide / Resources */}
      <div className="space-y-4 pb-8">
        <h2 className="text-lg text-gray-900 font-general font-bold tracking-tight">Resources</h2>
        <div className="bg-linear-to-r from-violet-600 to-indigo-600 rounded-2xl p-6 shadow-sm relative overflow-hidden">
          {/* Decorative background element */}
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-white opacity-10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10 max-w-lg">
            <h3 className="text-xl text-white font-general font-bold mb-2">Learn how top sellers scale their income</h3>
            <p className="text-sm text-white/80 font-general font-medium mb-5">
              We have compiled the absolute best practices from our top-performing stores to help you optimize your listings and make more sales.
            </p>
            <Link 
              href="https://blogs.metricmart.in/guide/" 
              target="_blank"
              className="inline-flex px-4 py-2.5 bg-white text-sm text-violet-900 font-general font-bold rounded-xl transition-transform hover:scale-105 shadow-sm"
            >
              Read the Guide
            </Link>
          </div>
        </div>
      </div>

    </main>
  );
};

export default Page;