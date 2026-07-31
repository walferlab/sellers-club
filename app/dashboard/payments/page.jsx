"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { EarningsCard, Last30DaysCard, TotalSalesCard, ConversionRateCard } from "@/modules/analytics/AnalyticsStats";
import PaymentsReceipt from "@/components/Payments/PaymentsReceipt";
import { HugeiconsIcon } from "@hugeicons/react";
import { BankIcon, CreditCardIcon, MoneyReceive01Icon, RupeeShieldIcon } from "@hugeicons/core-free-icons";
import ButtonUI from "@/components/CommonUI/ButtonUI";
import { createClient } from "@/utils/SupabaseClient";

// Load modal bundles only when the user opens them
const AddPaymentMethod = dynamic(() => import("@/components/Payments/AddPaymentMethod"), { ssr: false });
const WithdrawAmount   = dynamic(() => import("@/components/Payments/WithdrawAmount"),   { ssr: false });


const Page = ()=> {
    const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false)
    const [showWithdrawAmount, setShowWithdrawAmount] = useState(false)
    const [balance, setBalance] = useState(null)

    useEffect(() => {
        const supabase = createClient()
        async function loadBalance() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return
            const { data: wallet } = await supabase
                .from('wallets')
                .select('available_to_withdraw')
                .eq('seller_id', user.id)
                .single()
            if (wallet) setBalance(Number(wallet.available_to_withdraw))
        }
        loadBalance()
    }, [])

    const formatBalance = (n) => {
        if (n === null) return '—'
        if (n >= 1_000_000) return `₹${(n / 1_000_000).toFixed(1)}M`
        if (n >= 1_000) return `₹${(n / 1_000).toFixed(1)}K`
        return `₹${n}`
    }

    return(
        <main className="mx-auto px-4 sm:px-6 py-6 space-y-8">

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex flex-col bg-gray-700 p-4 rounded-xl gap-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-200 font-general font-medium uppercase">Balance</p>
                        <HugeiconsIcon icon={BankIcon} size={18} strokeWidth={1.5} className="text-gray-200/80"/>
                      </div>
                      <p className="text-2xl text-gray-100 font-general font-semibold">
                        {formatBalance(balance)}
                      </p>
                </div>
                <Last30DaysCard />
                <EarningsCard />
                <ConversionRateCard />
            </div>

            <div className="flex flex-col sm:flex-row gap-6">
                <div className="bg-gray-800 rounded-2xl max-w-sm font-general">
                    <p className="text-xs flex flex-row items-center gap-2 text-gray-300 font-medium tracking-wide uppercase p-4">
                        <HugeiconsIcon icon={CreditCardIcon} size={18} />Manage Payments
                    </p>
                    <hr className="w-full border border-gray-600/70" />
                    <div className="p-4 flex flex-col">
                        <p className="text-sm text-gray-100 font-medium pb-3">Add payment method to recieve your earnings in wallet.</p>
                        <ButtonUI title="Manage Methods" buttonType="primary-white" onClick={() => setShowAddPaymentMethod(true)} />
                        <p className="text-gray-300 font-medium text-xs gap-1 text-center pt-2">
                            Your payment information is safe.
                        </p>
                    </div>
                </div>

                <div className="bg-gray-200 rounded-2xl max-w-sm font-general">
                    <p className="text-xs flex flex-row items-center gap-2 text-gray-700 font-medium tracking-wide uppercase p-4">
                        <HugeiconsIcon icon={MoneyReceive01Icon} size={18} />Withdraw
                    </p>
                    <hr className="w-full border border-gray-300" />
                    <div className="p-4 flex flex-col">
                        <p className="text-sm text-gray-700 font-medium pb-3">Withdraw balance from your metricmart wallet by sending withdraw request.</p>
                        <ButtonUI title="Request Withdraw" buttonType="primary-black" onClick={() => setShowWithdrawAmount(true)} />
                        <p className="flex flex-row items-center text-gray-600 font-medium text-xs gap-1 justify-center pt-2">
                            <HugeiconsIcon icon={RupeeShieldIcon} size={14} /> Payments are secured by Razorpay.
                        </p>
                    </div>
                </div>


            </div>



            <PaymentsReceipt />

            {showAddPaymentMethod && (
                <AddPaymentMethod onClose={() => setShowAddPaymentMethod(false)} />
            )}
            {showWithdrawAmount && (
                <WithdrawAmount onClose={() => setShowWithdrawAmount(false)} />
            )}
        </main>
    )
}

export default Page;