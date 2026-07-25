'use server'

import { createClient } from '@/utils/SupabaseServer'
import { revalidatePath } from 'next/cache'
import { CATEGORIES } from '@/utils/constants'

type CreateProductInput = {
  title: string
  description: string
  category: string
  price: number
  discount: number
  assetKey: string
  imageKeys: string[]
  properties?: Record<string, string>
}

const MAX_PROPERTIES = 20
const MAX_PROPERTY_KEY_LENGTH = 60
const MAX_PROPERTY_VALUE_LENGTH = 120

export async function createProduct(input: CreateProductInput) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) return { error: 'Unauthorized. Please log in.' }

    const title = input.title?.trim()
    if (!title || title.length < 3 || title.length > 120) return { error: 'Title must be between 3 and 120 characters' }

    const description = (input.description || '').trim().slice(0, 5000)
    if (!description) return { error: 'Description is required' }

    if (!CATEGORIES.includes(input.category)) return { error: 'Invalid category' }

    const price = Number(input.price)
    if (!Number.isFinite(price) || price < 0 || price > 100000) return { error: 'Invalid price' }

    const discount = Number(input.discount) || 0
    if (discount < 0 || discount > 100) return { error: 'Invalid discount' }

    if (!input.assetKey) return { error: 'Invalid product file reference' }

    if (!Array.isArray(input.imageKeys) || input.imageKeys.length === 0 || input.imageKeys.length > 6) {
      return { error: 'Upload between 1 and 6 images' }
    }

    for (const path of input.imageKeys) {
      if (!path.includes('/product-images/')) return { error: 'Invalid image reference' }
    }

    const rawProperties = input.properties
    const properties: Record<string, string> = {}
    if (rawProperties && typeof rawProperties === 'object') {
      const entries = Object.entries(rawProperties)
      if (entries.length > MAX_PROPERTIES) return { error: `You can add up to ${MAX_PROPERTIES} properties` }
      
      for (const [rawKey, rawValue] of entries) {
        const key = String(rawKey).trim().slice(0, MAX_PROPERTY_KEY_LENGTH)
        const value = String(rawValue).trim().slice(0, MAX_PROPERTY_VALUE_LENGTH)
        if (!key || !value) continue
        properties[key] = value
      }
    }

    // Insert strictly matching your `products` table schema
    const { data, error } = await supabase
      .from('products')
      .insert({
        title,
        description,
        category: input.category,
        price,
        discount,
        asset_url: input.assetKey,
        image_urls: input.imageKeys, 
        properties: Object.keys(properties).length > 0 ? properties : null, 
        seller_id: user.id,
        is_live: false, // Save as draft initially
      })
      .select('id')
      .single()

    if (error) {
      console.error('Database Insert Error:', error)
      return { error: error.message || 'Failed to create product in database.' }
    }

    return { id: data.id as string }
  } catch (err: any) {
    console.error('Server Action Error:', err)
    return { error: 'An unexpected server error occurred.' }
  }
}

export async function markProductLive(productId: string) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) return { error: 'Unauthorized' }

    const { error } = await supabase
      .from('products')
      .update({ is_live: true })
      .eq('id', productId)
      .eq('seller_id', user.id)

    if (error) return { error: error.message || 'Failed to publish product' }
    
    revalidatePath('/dashboard/products')
    return { success: true }
  } catch (err) {
    return { error: 'An unexpected server error occurred.' }
  }
}

type UpdateProductInput = {
  id: string
  title: string
  description: string
  category: string
  price: number
  discount: number
  imageKeys: string[]
  properties?: Record<string, string>
}

export async function updateProduct(input: UpdateProductInput) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { error: 'Unauthorized' }

    if (!input.id) return { error: 'Product ID is required' }

    const title = input.title?.trim()
    if (!title || title.length < 3) return { error: 'Title is too short' }
    
    const description = (input.description || '').trim()
    if (!description) return { error: 'Description is required' }
    
    if (!CATEGORIES.includes(input.category)) return { error: 'Invalid category' }
    
    const price = Number(input.price)
    if (!Number.isFinite(price) || price < 0) return { error: 'Invalid price' }
    
    const discount = Number(input.discount) || 0
    if (discount < 0 || discount > 100) return { error: 'Invalid discount' }

    if (!Array.isArray(input.imageKeys) || input.imageKeys.length === 0) {
      return { error: 'Upload at least 1 image' }
    }

    const properties: Record<string, string> = {}
    if (input.properties && typeof input.properties === 'object') {
      for (const [k, v] of Object.entries(input.properties)) {
        if (k.trim() && v.trim()) properties[k.trim()] = v.trim()
      }
    }

    const { error } = await supabase
      .from('products')
      .update({
        title,
        description,
        category: input.category,
        price,
        discount,
        image_urls: input.imageKeys,
        properties: Object.keys(properties).length > 0 ? properties : null,
      })
      .eq('id', input.id)
      .eq('seller_id', user.id)

    if (error) return { error: error.message || 'Failed to update product' }

    revalidatePath('/dashboard/products')
    revalidatePath(`/dashboard/products/edit/${input.id}`)

    return { success: true }
  } catch (err) {
    return { error: 'An unexpected server error occurred.' }
  }
}