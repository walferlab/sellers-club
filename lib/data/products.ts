// lib/data/products.ts
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export const getProduct = cache(async (id: string) => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
})