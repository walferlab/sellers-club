'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/SupabaseClient'
import EditInfo from '@/components/Settings/EditInfo'

// ─── UI Helpers ─────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-[13px] text-gray-500 font-medium">{label}</p>
      <p className="text-[14px] text-gray-900 font-medium truncate">{value || '—'}</p>
    </div>
  )
}

function FeeRow({ label, value, note }: { label: string, value: string, note: string }) {
  return (
    <div className="flex flex-row items-start justify-between gap-4 py-4 border-b border-gray-100 last:border-0 last:pb-0">
      <div className="max-w-[280px] sm:max-w-sm">
        <p className="text-[14px] text-gray-900 font-medium">{label}</p>
        <p className="text-[13px] text-gray-500 mt-0.5 leading-relaxed">{note}</p>
      </div>
      <span className="flex-shrink-0 text-[12px] font-medium text-gray-700 bg-gray-100 px-2 py-1 rounded-md">
        {value}
      </span>
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function SettingsPage() {
  const router = useRouter()
  const [showEditInfo, setShowEditInfo] = useState(false)
  const [profile, setProfile] = useState({ full_name: '', email: '', phone_no: '' })
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  const [loggingOut, setLoggingOut] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return setLoading(false)
      
      const { data } = await supabase
        .from('sellers')
        .select('full_name, email, phone_no')
        .eq('id', user.id)
        .single()
        
      if (data) {
        setProfile({ 
          full_name: data.full_name ?? '', 
          email: data.email ?? user.email ?? '', 
          phone_no: data.phone_no ?? '' 
        })
      }
      setLoading(false)
    })
  }, [showEditInfo])

  const handleLogout = async () => {
    setLoggingOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  const isMatch = confirmText.trim() === 'DELETE'

  const cancelConfirm = () => {
    setConfirming(false)
    setConfirmText('')
    setDeleteError('')
  }

  const handleDelete = async () => {
    if (!isMatch || deleting) return
    setDeleting(true)
    setDeleteError('')
    
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()

      const res = await fetch('/api/seller/close-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error || 'Failed to close account')
      }

      await supabase.auth.signOut()
      router.replace('/goodbye')
    } catch (err: any) {
      setDeleteError(err.message || 'Something went wrong. Try again.')
      setDeleting(false)
    }
  }

  return (
    <main className={`max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-10 font-general transition-opacity duration-500 ease-out ${mounted ? 'opacity-100' : 'opacity-0'}`}>
      
      <div>
        <h1 className="text-[20px] text-gray-900 font-medium tracking-tight">Settings</h1>
        <p className="text-[14px] text-gray-500 mt-1">Manage your account preferences and configurations.</p>
      </div>

      <div className="space-y-6">

        {/* ── Basic Information ── */}
        <section className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[15px] text-gray-900 font-medium">Personal Details</h2>
            <button
              onClick={() => setShowEditInfo(true)}
              className="text-[13px] font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm"
            >
              Edit
            </button>
          </div>

          {loading ? (
            <div className="space-y-5">
              {[1, 2, 3].map(i => (
                <div key={i} className="space-y-1.5">
                  <div className="w-16 h-2.5 rounded bg-gray-100 animate-pulse" />
                  <div className="w-40 h-4 rounded bg-gray-100 animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8">
              <InfoRow label="Email Address" value={profile.email} />
              <InfoRow label="Full Name" value={profile.full_name} />
              <InfoRow label="Mobile Number" value={profile.phone_no} />
            </div>
          )}
        </section>

        {/* ── Commission & Fees ── */}
        <section className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
          <h2 className="text-[15px] text-gray-900 font-medium mb-1">Platform Fees</h2>
          <p className="text-[13px] text-gray-500 mb-5">A breakdown of how fees are calculated for your store.</p>
          
          <div className="flex flex-col">
            <FeeRow
              label="Sales Commission"
              value="5%"
              note="Charged per successful sale for seller support and platform access."
            />
            <FeeRow
              label="Infrastructure Fee"
              value="2%"
              note="Covers payment processing and secure file delivery."
            />
          </div>
        </section>

        {/* ── Session Actions ── */}
        <section className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
          <div>
            <h2 className="text-[15px] text-gray-900 font-medium">Log Out</h2>
            <p className="text-[13px] text-gray-500 mt-0.5">End your session on this device.</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="text-[13px] font-medium text-gray-700 bg-white border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
          >
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </button>
        </section>

        {/* ── Danger Zone ── */}
        <section className="bg-white border border-red-100 rounded-xl p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15px] text-red-600 font-medium">Danger Zone</h2>
            <p className="text-[13px] text-gray-500 mt-0.5">
              Permanently delete your account and all associated data. This cannot be undone.
            </p>
          </div>

          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="text-[13px] font-medium text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-lg transition-colors"
            >
              Close Account
            </button>
          ) : (
            <div className="pt-2">
              <p className="text-[13px] text-gray-700 mb-2">
                Type <span className="font-medium text-gray-900">DELETE</span> to confirm.
              </p>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                disabled={deleting}
                autoFocus
                className="w-full sm:w-64 px-3 py-2 mb-3 rounded-lg border border-gray-200 bg-white text-[14px] focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-400 disabled:opacity-60 transition-all shadow-sm"
              />

              {deleteError && <p className="text-[13px] text-red-600 mb-3">{deleteError}</p>}

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDelete}
                  disabled={!isMatch || deleting}
                  className="px-4 py-2 bg-red-600 text-white text-[13px] font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                >
                  {deleting ? 'Closing…' : 'Confirm'}
                </button>
                <button
                  onClick={cancelConfirm}
                  disabled={deleting}
                  className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-[13px] font-medium rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

      </div>

      {showEditInfo && <EditInfo onClose={() => setShowEditInfo(false)} />}
    </main>
  )
}