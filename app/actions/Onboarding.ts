'use server'

import { createClient } from '@/utils/SupabaseServer'
import { revalidatePath } from 'next/cache'

export async function completeSellerOnboarding({
  name,
  phone_no,
}: {
  name: string
  phone_no?: string
}) {
  const supabase = await createClient()

  // 1. Verify the user is authenticated
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('Unauthorized. Please sign in first.')
  }

  // 2. Validate the input
  const trimmedName = name.trim()
  if (!trimmedName || trimmedName.length < 2) {
    throw new Error('Full name must be at least 2 characters.')
  }

  // 3. Update the existing seller row
  const { error: sellerErr } = await supabase
    .from('sellers')
    .update({
      full_name: trimmedName,
      phone_no: phone_no?.trim() || null,
    })
    .eq('id', user.id)

  if (sellerErr) {
    throw new Error(sellerErr.message || 'Failed to save seller profile.')
  }

  // 4. Refresh the frontend state
  revalidatePath('/dashboard')
  
  return { success: true }
}