'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronDownIcon, CloudUploadIcon, Coupon01Icon, Delete02Icon, DragDropVerticalIcon, File02Icon, Image02Icon, InformationCircleIcon, Loading03Icon, PercentSquareIcon, PlusSignIcon, RupeeIcon } from '@hugeicons/core-free-icons'
import { createProduct, markProductLive } from '@/app/actions/Products'
import { createClient } from '@/utils/SupabaseClient'
import { CATEGORIES } from '@/utils/constants'

import LabelUI from '@/components/CommonUI/LabelUI';
import InputFieldUI from '@/components/CommonUI/InputField';
import TextAreaUI from "@/components/CommonUI/TextArea";

const supabase = createClient()

const MAX_IMAGES = 6
const MAX_PROPERTIES = 20
const MAX_IMAGE_SIZE = 5 * 1024 * 1024 
const MAX_ASSET_SIZE = 500 * 1024 * 1024 
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_ASSET_TYPES = [
  'application/pdf', 'application/epub+zip', 'application/zip', 
  'application/x-zip-compressed', 'video/mp4', 'audio/mpeg'
]

type ImageItem = { id: string; file: File; preview: string }
type Step = 'idle' | 'uploading-images' | 'saving-db' | 'uploading-asset'

function slugify(input: string) {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '').slice(0, 60) || 'image'
}

async function uploadImageToSupabase(file: File, title: string, userId: string) {
  const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/)
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg'
  const storagePath = `${userId}/${slugify(title)}-${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage.from('product-images').upload(storagePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })

  if (error) throw new Error(error.message || 'Image upload failed')
  
  const { data } = supabase.storage.from('product-images').getPublicUrl(storagePath)
  return data.publicUrl
}

export default function CreateProductForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [price, setPrice] = useState('')
  const [discount, setDiscount] = useState('')
  const [properties, setProperties] = useState<{ id: string; key: string; value: string }[]>([
    { id: `${Date.now()}`, key: '', value: '' },
  ])
  const [asset, setAsset] = useState<File | null>(null)
  const [images, setImages] = useState<ImageItem[]>([])
  const dragIndexRef = useRef<number | null>(null)

  const [step, setStep] = useState<Step>('idle')
  const [progress, setProgress] = useState(0)
  const [imageProgress, setImageProgress] = useState({ done: 0, total: 0 })
  const [error, setError] = useState<string | null>(null)

  const assetInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const isSubmitting = step !== 'idle'

  useEffect(() => {
    return () => images.forEach((img) => URL.revokeObjectURL(img.preview))
  }, [images])

  const handleAssetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    if (!ALLOWED_ASSET_TYPES.includes(file.type)) return setError('Unsupported file type. Use PDF, EPUB, ZIP, MP4 or MP3.')
    if (file.size > MAX_ASSET_SIZE) return setError('File is too large. Max size is 500MB.')
    setAsset(file)
    if (assetInputRef.current) assetInputRef.current.value = ''
  }

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setError(null)

    const remainingSlots = MAX_IMAGES - images.length
    if (remainingSlots <= 0) return setError('You can upload up to 6 images.')

    const valid: ImageItem[] = []
    for (const file of files.slice(0, remainingSlots)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) { setError('Images must be JPG, PNG or WEBP.'); continue }
      if (file.size > MAX_IMAGE_SIZE) { setError('Each image must be under 5MB.'); continue }
      valid.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, preview: URL.createObjectURL(file) })
    }
    setImages((prev) => [...prev, ...valid])
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id)
      if (target) URL.revokeObjectURL(target.preview)
      return prev.filter((img) => img.id !== id)
    })
  }

  const addPropertyRow = () => {
    if (properties.length >= MAX_PROPERTIES) return
    setProperties((prev) => [...prev, { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, key: '', value: '' }])
  }

  const updatePropertyRow = (id: string, field: 'key' | 'value', value: string) => {
    setProperties((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)))
  }

  const removePropertyRow = (id: string) => setProperties((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev))

  const handleDragStart = (index: number) => { dragIndexRef.current = index }
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    const from = dragIndexRef.current
    if (from === null || from === index) return
    setImages((prev) => {
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(index, 0, moved)
      return next
    })
    dragIndexRef.current = index
  }
  const handleDragEnd = () => { dragIndexRef.current = null }

  const validate = () => {
    if (title.trim().length < 3) return 'Title must be at least 3 characters.'
    if (!description.trim()) return 'Add a short description.'
    const priceNum = Number(price)
    if (!price || Number.isNaN(priceNum) || priceNum < 0) return 'Enter a valid price.'
    if (discount) {
      const d = Number(discount)
      if (Number.isNaN(d) || d < 0 || d > 100) return 'Discount must be between 0 and 100.'
    }
    if (!asset) return 'Upload your product file.'
    if (images.length === 0) return 'Upload at least 1 image.'

    const filledKeys = new Set<string>()
    for (const row of properties) {
      const key = row.key.trim(), value = row.value.trim()
      if (!key && !value) continue
      if (!key || !value) return 'Each property needs both a name and a value.'
      if (filledKeys.has(key.toLowerCase())) return `Duplicate property name: "${key}".`
      filledKeys.add(key.toLowerCase())
    }
    return null
  }

  const buildPropertiesObject = () => {
    const result: Record<string, string> = {}
    for (const row of properties) {
      const key = row.key.trim(), value = row.value.trim()
      if (key && value) result[key] = value
    }
    return result
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const validationError = validate()
    if (validationError) return setError(validationError)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('Your session has expired.'); setStep('idle'); return }

      // 1. Upload Images (Supabase)
      setStep('uploading-images')
      setImageProgress({ done: 0, total: images.length })
      const imageKeys: string[] = []
      for (const img of images) {
        const path = await uploadImageToSupabase(img.file, title, user.id)
        imageKeys.push(path)
        setImageProgress((p) => ({ ...p, done: p.done + 1 }))
      }

      // 2. Fetch Presigned URL (Fast API Call)
      setStep('saving-db')
      const presignRes = await fetch('/api/upload/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'asset', fileName: asset!.name, contentType: asset!.type, title }),
      })
      if (!presignRes.ok) {
        const err = await presignRes.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to prepare upload')
      }
      
      const { url, fields, key } = await presignRes.json()

      // 3. Create Product in DB *Before* Heavy Upload
      const createRes = await createProduct({
        title,
        description,
        category,
        price: Number(price),
        discount: discount ? Number(discount) : 0,
        assetKey: key, // No fileType passed here
        imageKeys,
        properties: buildPropertiesObject(),
      })

      // Check for errors returned by Server Action
      if (createRes.error || !createRes.id) {
        throw new Error(createRes.error || 'Failed to create product. Please try again later')
      }
      
      const productId = createRes.id

      // 4. Safely Upload Heavy Asset to S3
      setStep('uploading-asset')
      setProgress(0)
      const formData = new FormData()
      Object.entries(fields as Record<string, string>).forEach(([k, v]) => formData.append(k, v))
      formData.append('file', asset!)

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', url)
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve()
          else reject(new Error('File upload failed. Product saved as draft.'))
        }
        xhr.onerror = () => reject(new Error('File upload failed. Product saved as draft.'))
        xhr.send(formData)
      })

      // 5. Publish
      const publishRes = await markProductLive(productId)
      if (publishRes.error) {
        throw new Error(publishRes.error)
      }
      
      router.push(`/dashboard/products/`)
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setStep('idle')
    }
  }

  const submitLabel = () => {
    if (step === 'uploading-images') return `Uploading images ${imageProgress.done}/${imageProgress.total}`
    if (step === 'saving-db') return 'Creating product…'
    if (step === 'uploading-asset') return `Uploading file (${progress}%)`
    return 'Publish product'
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8 font-general font-medium">
      {error && <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px]">{error}</div>}

      <div className="space-y-4">

        {/* Title of product */}
        <div className='relative'>
          <LabelUI text='Title' />
          <InputFieldUI value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} disabled={isSubmitting} placeholder="Give a name to your product" />
          <p className="absolute right-2 -bottom-6 text-xs font-general font-medium text-gray-400">{title.length}/60</p>
        </div>

        {/* Description */}
        <div className='relative'>
          <LabelUI text='Description' />
          <TextAreaUI value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} disabled={isSubmitting} rows={3} placeholder="What's included, who it's for, and why it's worth buying." />
          <p className="absolute right-1 -bottom-5 text-xs font-general font-medium text-gray-400">{description.length}/5000</p>
        </div>

        {/* Category, Price and Discount */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className='relative'>
            <LabelUI text="Category"/>
            <select value={category} onChange={(e) => setCategory(e.target.value)} disabled={isSubmitting} className="w-full px-2 py-2 pr-6 rounded-lg border border-gray-300 bg-zinc-200/80 outline-none text-[14px] truncate text-gray-900 transition-all cursor-pointer appearance-none">
              {CATEGORIES.map((c) => <option key={c} value={c} className='font-medium'>{c}</option>)}
            </select>
            <HugeiconsIcon icon={ChevronDownIcon} size={16} strokeWidth={2} className='absolute bottom-2.5 right-3 text-black/90'/>
          </div>

          {/* Price of product */}
          <div className='relative'>
            <LabelUI text='Price' />
            <input 
              type="number" 
              min={0} 
              max={100000}
              value={price} 
              onChange={(e) => setPrice(e.target.value)} 
              disabled={isSubmitting} 
              placeholder="99.00" 
              className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 bg-zinc-200/80 outline-none text-[14px] text-gray-900 transition-all pl-6 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
            />
            <HugeiconsIcon icon={RupeeIcon} size={14} strokeWidth={2} className='absolute bottom-3 left-2 text-gray-600' />
          </div>

          {/* Discount percentage */}
          <div className='relative'>
            <LabelUI text='Discount' />
            <input 
              type="number" 
              min={0} 
              max={100}
              value={discount} 
              onChange={(e) => setDiscount(e.target.value)} 
              disabled={isSubmitting} 
              placeholder="0.00" 
              className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 bg-zinc-200/80 outline-none text-[14px] text-gray-900 transition-all pl-8 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
            />
            <HugeiconsIcon icon={PercentSquareIcon} size={16} strokeWidth={2} className='absolute bottom-3 left-2 text-gray-600'/>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <LabelUI text='Properties' />
          {properties.length < MAX_PROPERTIES && (
            <button type="button" onClick={addPropertyRow} disabled={isSubmitting} className="text-[13px] font-medium text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-1 disabled:opacity-50">
              <HugeiconsIcon icon={PlusSignIcon} size={14} strokeWidth={2}/> Add property
            </button>
          )}
        </div>

        <p className="flex items-center gap-1 text-[12px] text-gray-500 mb-3 tracking-wide"><HugeiconsIcon icon={InformationCircleIcon} size={14} /> Extra details shown on the product page</p>

        <div className="space-y-2">
          {properties.map((row) => (
            <div key={row.id} className="flex items-center gap-2">
              <InputFieldUI value={row.key} onChange={(e) => updatePropertyRow(row.id, 'key', e.target.value)} disabled={isSubmitting} maxLength={60} placeholder="Property" />

              <InputFieldUI value={row.value} onChange={(e) => updatePropertyRow(row.id, 'value', e.target.value)} disabled={isSubmitting} maxLength={120} placeholder="Value" />

              <button type="button" onClick={() => removePropertyRow(row.id)} disabled={isSubmitting || properties.length === 1} className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-80 bg-gray-200 hover:bg-gray-200 rounded-lg">
                <HugeiconsIcon icon={Delete02Icon} size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <LabelUI text={`Images (${images.length}/${MAX_IMAGES})`} />
          {images.length > 1 && <span className="text-[12px] text-gray-400">Drag to reorder, first image is the cover</span>}
        </div>

        <input ref={imageInputRef} type="file" accept={ALLOWED_IMAGE_TYPES.join(',')} multiple onChange={handleImagesChange} disabled={isSubmitting} className="hidden" />

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {images.map((img, index) => (
            <div key={img.id} draggable={!isSubmitting} onDragStart={() => handleDragStart(index)} onDragOver={(e) => handleDragOver(e, index)} onDragEnd={handleDragEnd} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group cursor-grab active:cursor-grabbing">

              <img src={img.preview} alt="" className="w-full h-full object-cover pointer-events-none" />

              {index === 0 && <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-medium">Cover</span>}

              <span className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <HugeiconsIcon icon={DragDropVerticalIcon} size={14} />
              </span>

              {!isSubmitting && <button type="button" onClick={() => removeImage(img.id)} className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <HugeiconsIcon icon={Delete02Icon} size={14} />
              </button>}

            </div>
          ))}
          {images.length < MAX_IMAGES && (
            <button type="button" onClick={() => imageInputRef.current?.click()} disabled={isSubmitting} className="aspect-square rounded-lg bg-gray-200/80 hover:bg-gray-200 transition-colors flex flex-col items-center justify-center gap-1 text-gray-500 disabled:opacity-50">
              <HugeiconsIcon icon={Image02Icon} size={18} />
              <span className="text-[13px] font-medium">Add image</span>
            </button>
          )}
        </div>
      </div>

      <div>
        <LabelUI text="Product file" />
        <input ref={assetInputRef} type="file" accept={ALLOWED_ASSET_TYPES.join(',')} onChange={handleAssetChange} disabled={isSubmitting} className="hidden" />
        {asset ? (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-gray-200 bg-gray-50">
            <div className="flex items-center gap-3 min-w-0">
              <HugeiconsIcon icon={File02Icon} size={20} className="text-gray-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-gray-900 truncate">{asset.name}</p>
                <p className="text-[12px] text-gray-500">{(asset.size / (1024 * 1024)).toFixed(1)} MB</p>
              </div>
            </div>
            {!isSubmitting && <button type="button" onClick={() => setAsset(null)} className="text-gray-400 hover:text-red-600 transition-colors"><HugeiconsIcon icon={Delete02Icon} size={18} /></button>}
          </div>
        ) : (
          <button type="button" onClick={() => assetInputRef.current?.click()} disabled={isSubmitting} className="w-full flex flex-col items-center justify-center gap-1 px-4 py-8 rounded-lg bg-gray-200 transition-colors text-gray-500 cursor-pointer disabled:opacity-50">
            <HugeiconsIcon icon={CloudUploadIcon} size={22} className="mb-1" />
            <span className="text-[14px] font-medium">Click to upload your file</span>
            <span className="text-[12px] text-gray-400">PDF, EPUB, ZIP, MP4 or MP3 (up to 500MB)</span>
          </button>
        )}
      </div>

      <div className="sticky bottom-14 sm:bottom-0 bg-linear-to-t from-white to-transparent w-full flex items-center justify-end py-4 border-0">
        <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 text-white font-medium text-[13px] hover:bg-zinc-800 transition-colors disabled:opacity-60 w-full max-w-sm justify-center cursor-pointer">
          {isSubmitting && <HugeiconsIcon icon={Loading03Icon} size={16} className="animate-spin" />}
          {submitLabel()}
        </button>
      </div>
    </form>
  )
}