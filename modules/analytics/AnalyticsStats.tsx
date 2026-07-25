"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { 
  MoneyBag02Icon, 
  ChartLineData02Icon, 
  Calendar03Icon, 
  ShoppingCart02Icon, 
  Calculator01Icon, 
  Target02Icon, 
  ViewIcon, 
  Package02Icon, 
  FlashIcon 
} from "@hugeicons/core-free-icons";

// ---------- Formatters ----------
const formatNumber = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : n.toString();

const formatCurrency = (n: number) => `₹${formatNumber(n)}`; 
const formatPercent = (n: number) => `${n}%`;

// ---------- Standardized UI Cards ----------

export function EarningsCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Earnings</p>
        <HugeiconsIcon icon={MoneyBag02Icon} size={18} strokeWidth={1.5} className="text-violet-800/90" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatCurrency(value)}</p>
    </div>
  );
}

export function GrossSalesVolumeCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Gross Sales Volume</p>
        <HugeiconsIcon icon={ChartLineData02Icon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatCurrency(value)}</p>
    </div>
  );
}

export function Last30DaysCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Last 30 Days</p>
        <HugeiconsIcon icon={Calendar03Icon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatCurrency(value)}</p>
    </div>
  );
}

export function TotalSalesCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Total Sales</p>
        <HugeiconsIcon icon={ShoppingCart02Icon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatNumber(value)}</p>
    </div>
  );
}

export function AverageOrderValueCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Avg Order Value</p>
        <HugeiconsIcon icon={Calculator01Icon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatCurrency(value)}</p>
    </div>
  );
}

export function ConversionRateCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Conversion Rate</p>
        <HugeiconsIcon icon={Target02Icon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatPercent(value)}</p>
    </div>
  );
}

export function TotalViewsCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Total Views</p>
        <HugeiconsIcon icon={ViewIcon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatNumber(value)}</p>
    </div>
  );
}

export function TotalProductsCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Total Products</p>
        <HugeiconsIcon icon={Package02Icon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatNumber(value)}</p>
    </div>
  );
}

export function LiveProductsCard({ value = 0 }: { value?: number }) {
  return (
    <div className="flex flex-col bg-gray-100 p-4 rounded-2xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 font-general font-medium">Live Products</p>
        <HugeiconsIcon icon={FlashIcon} size={18} strokeWidth={1.5} className="text-violet-800/80" />
      </div>
      <p className="text-lg text-gray-700/90 font-general font-medium">{formatNumber(value)}</p>
    </div>
  );
}