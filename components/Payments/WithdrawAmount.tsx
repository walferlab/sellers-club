'use client'

import { useEffect, useState } from 'react'
import { Cancel01Icon, MoneyExchange02Icon, Loading03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createClient } from '@/utils/SupabaseClient'

type Props = {
  onClose: () => void
}

export default function WithdrawAmount({ onClose }: Props) {
  const [amount, setAmount] = useState('')
  const [vpa, setVpa] = useState('')
  const [availableBalance, setAvailableBalance] = useState<number | null>(null)
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  const [userId, setUserId] = useState<string | null>(null)

  // ── Load live balance and UPI from the Wallets table ───────────────────────
  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setUserId(user.id)

      // The wallets table has available_to_withdraw pre-calculated perfectly
      const { data: wallet } = await supabase
        .from('wallets')
        .select('available_to_withdraw, vpa')
        .eq('seller_id', user.id)
        .single()

      if (wallet) {
        setVpa(wallet.vpa ?? '')
        setAvailableBalance(Number(wallet.available_to_withdraw))
      }
      setLoading(false)
    }

    load()
  }, [])

  // ── Submit ───────────────────────────────────────────────────────────────────
  async function handleRequest() {
    setError(null)

    const parsedAmount = parseFloat(amount)

    // Basic Client-side validation
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid amount.')
      return
    }
    if (availableBalance !== null && parsedAmount > availableBalance) {
      setError('Withdrawal amount exceeds your available balance.')
      return
    }
    if (!userId || !vpa) {
      setError('Please add a UPI ID in your settings first.')
      return
    }

    setSaving(true)
    const supabase = createClient()

    // ── Insert into the new withdrawal_requests table ───────────────────────
    // Our Postgres trigger automatically locks the row, checks the exact balance, 
    // prevents double-spending, and deducts the funds securely.
    const { error: insertErr } = await supabase
      .from('withdrawal_requests')
      .insert({
        seller_id: userId,
        amount: parsedAmount,
        vpa: vpa // Uses the exact UPI ID currently saved to the wallet
      })

    setSaving(false)

    if (insertErr) {
      // If our trigger catches an insufficient balance, it throws an error we can display
      setError(insertErr.message || 'Failed to submit withdrawal request. Please try again.')
    } else {
      setSuccess(true)
      setTimeout(onClose, 1000)
    }
  }

  const formatBalance = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  const emptyBalance = availableBalance === null || availableBalance <= 0

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center font-general" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200" onClick={onClose} />
      <div className="relative z-50 w-full sm:max-w-lg overflow-y-auto scrollbar-none rounded-t-3xl sm:rounded-2xl bg-zinc-50 border-t sm:border border-zinc-200 shadow-2xl animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
        <div className="mx-auto mt-3 mb-1 h-1.5 w-12 rounded-full bg-zinc-300 sm:hidden" />
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b-2 border-zinc-200 bg-zinc-50/95 backdrop-blur-sm">
          <span className="text-lg font-semibold text-black/80">Withdraw Funds</span>
          <button onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200 transition-colors cursor-pointer">
            <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={2} />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-5 space-y-5">
          {loading ? (
            <div className="flex justify-center py-8">
              <HugeiconsIcon icon={Loading03Icon} size={24} className="text-violet-500 animate-spin" />
            </div>
          ) : (
            <>
              <div className="flex items-start gap-2 bg-violet-50 border border-violet-100 rounded-xl p-3">
                <div>
                  <p className="text-xs font-general font-medium text-violet-700 leading-relaxed">
                    Funds will be transferred to your linked UPI ID. 
                  </p>
                  <p className="text-xs font-general font-bold text-violet-800 mt-1">
                    {vpa || <span className="text-red-500">No UPI ID linked</span>}
                  </p>
                </div>
              </div>

              <div className="bg-gray-100 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-general font-medium mb-0.5">Available Balance</p>
                  <p className={`text-xl font-general font-bold ${emptyBalance ? 'text-red-500' : 'text-violet-600/80'}`}>
                    {availableBalance !== null ? formatBalance(availableBalance) : '…'}
                  </p>
                  <p className="text-xs text-gray-400 font-general font-medium mt-0.5">
                    Ready to withdraw
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="withdraw-amount" className="text-sm font-medium font-general text-gray-600">
                  Withdrawal Amount
                </label>
                <input
                  id="withdraw-amount"
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="0.00"
                  disabled={emptyBalance || !vpa}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm text-black font-general font-medium placeholder-gray-400 outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              {error && <p className="text-sm font-general text-red-500 font-medium">{error}</p>}
              {success && <p className="text-sm font-general text-green-600 font-medium">Withdrawal request submitted successfully!</p>}
            </>
          )}
        </div>

        {!loading && (
          <div className="px-4 sm:px-6 pb-6 pt-1">
            <button
              onClick={handleRequest}
              disabled={saving || emptyBalance || !vpa}
              className="w-full flex items-center justify-center gap-2 bg-violet-600/80 text-white text-sm font-general font-medium py-2.5 rounded-xl hover:bg-violet-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {saving ? <HugeiconsIcon icon={Loading03Icon} size={16} className="animate-spin" /> : <HugeiconsIcon icon={MoneyExchange02Icon} size={16} strokeWidth={2} />}
              {saving ? 'Verifying & Requesting…' : 'Request Withdraw'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}