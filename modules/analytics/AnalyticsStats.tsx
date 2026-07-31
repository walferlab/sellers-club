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

// ---------- Standardized UI Card ----------

const StatCard = ({label, ICON, value}:{label:string, ICON:any, value:string})=> {
  return(
    <div className="flex flex-col bg-gray-100 p-4 rounded-xl gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray- font-general font-medium uppercase">{label}</p>
        <HugeiconsIcon icon={ICON} size={18} strokeWidth={1.5} className="text-gray-900/80" />
      </div>
      <p className="text-2xl text-gray-900 font-general font-semibold">{value}</p>
    </div>
  )
}

// ------------All stats Cards------------

export function EarningsCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Earnings" ICON={MoneyBag02Icon} value={formatCurrency(value)} />
  );
}

export function GrossSalesVolumeCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Gross Sales Volume" ICON={ChartLineData02Icon} value={formatCurrency(value)} />
  );
}

export function Last30DaysCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Last 30 Days" ICON={Calendar03Icon} value={formatCurrency(value)} />
  );
}

export function TotalSalesCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Total Sales" ICON={ShoppingCart02Icon} value={formatNumber(value)} />
  );
}

export function AverageOrderValueCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Avg Order Value" ICON={Calculator01Icon} value={formatCurrency(value)} />
  );
}

export function ConversionRateCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Conversion Rate" ICON={Target02Icon} value={formatPercent(value)} />
  );
}

export function TotalViewsCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Total Views" ICON={ViewIcon} value={formatNumber(value)} />
  );
}

export function TotalProductsCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Total Products" ICON={Package02Icon} value={formatNumber(value)} />
  );
}

export function LiveProductsCard({ value = 0 }: { value?: number }) {
  return (
    <StatCard label="Live Products" ICON={FlashIcon} value={formatNumber(value)} />
  );
}