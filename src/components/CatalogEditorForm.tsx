import { ChangeEvent, FormEvent, useState } from 'react'
import { ImagePlus, Loader2, Save, Trash2, X } from 'lucide-react'
import { uploadImageApi } from '../services/api'
import {
  CATEGORY_LABELS,
  CatalogItem,
  CatalogItemInput,
  ItemCategory,
  ItemKind,
  KIND_LABELS,
} from '../types/catalog'
import { normalizeDigitsToEnglish, slugifyCatalogTitle } from '../utils/format'
import { compressImageFile } from '../utils/imageUpload'

interface CatalogEditorFormProps {
  initialItem?: CatalogItem
  serverConnected: boolean
  onSave: (input: CatalogItemInput) => Promise<{ ok: boolean; error?: string }>
  onCancel: () => void
}

export function CatalogEditorForm({
  initialItem,
  serverConnected,
  onSave,
  onCancel,
}: CatalogEditorFormProps) {
  const [kind, setKind] = useState<ItemKind>(initialItem?.kind || 'product')
  const [category, setCategory] = useState<ItemCategory>(
    initialItem?.category || 'bbq_fire',
  )
  const [title, setTitle] = useState(initialItem?.title || '')
  const [subtitle, setSubtitle] = useState(initialItem?.subtitle || '')
  const [slug, setSlug] = useState(initialItem?.slug || '')
  const [sku, setSku] = useState(initialItem?.sku || `ZG-${String(Date.now()).slice(-3)}`)
  const [unitLabel, setUnitLabel] = useState(
    initialItem?.unitLabel || 'بسته کامل',
  )
  const [priceStr, setPriceStr] = useState(
    initialItem ? String(initialItem.priceToman) : '',
  )
  const [deliveryEstimate, setDeliveryEstimate] = useState(
    initialItem?.deliveryEstimate || 'ارسال زیر ۹۰ دقیقه',
  )
  const [featured, setFeatured] = useState(initialItem?.featured ?? true)
  const [inStock, setInStock] = useState(initialItem?.inStock ?? true)
  const [images, setImages] = useState<string[]>(
    initialItem?.images?.length ? initialItem.images : ['/images/product-bbq-firewood.webp'],
  )
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [description, setDescription] = useState(initialItem?.description || '')
  const [includesText, setIncludesText] = useState(
    initialItem?.includes.join('\n') || '',
  )
  const [zoneNote, setZoneNote] = useState(
    initialItem?.zoneNote || 'ارسال و پشتیبانی در تمام فلکه‌های شهرک زعفرانیه',
  )

  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      const compressed = await compressImageFile(file)
      if (serverConnected) {
        const res = await uploadImageApi(compressed)
        if (res.ok && res.url) {
          setImages((prev) => [...prev, res.url!])
        } else {
          setError(res.error || 'آپلود تصویر ناموفق بود.')
        }
      } else {
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setImages((prev) => [...prev, reader.result as string])
          }
        }
        reader.readAsDataURL(compressed)
      }
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    setImages((prev) => [...prev, trimmed])
    setImageUrlInput('')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const parsedPrice = Number(normalizeDigitsToEnglish(priceStr).replace(/[^\d]/g, ''))
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('مبلغ قیمت را به صورت عدد معتبر وارد کنید.')
      return
    }

    setSaving(true)
    const includes = includesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const payload: CatalogItemInput = {
      slug: slug.trim() || slugifyCatalogTitle(title),
      sku: sku.trim() || `ZG-${String(Date.now()).slice(-4)}`,
      kind,
      category,
      title: title.trim(),
      subtitle: subtitle.trim(),
      unitLabel: unitLabel.trim(),
      priceToman: parsedPrice,
      deliveryEstimate: deliveryEstimate.trim(),
      featured,
      inStock,
      isDemo: false,
      images: images.length > 0 ? images : ['/images/hero-villa-lifestyle.webp'],
      description: description.trim(),
      includes,
      zoneNote: zoneNote.trim(),
    }

    const res = await onSave(payload)
    setSaving(false)
    if (!res.ok) {
      setError(res.error || 'ذخیره تغییرات با خطا مواجه شد.')
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-ivory-light border border-forest/15 rounded-sm p-5 sm:p-6 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-forest/10 pb-4">
        <h2 className="text-base sm:text-lg font-extrabold text-forest">
          {initialItem ? `ویرایش: ${initialItem.title}` : 'افزودن کالا یا سرویس جدید'}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="انصراف"
          className="p-2 text-charcoal-muted hover:text-forest cursor-pointer"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="ed-kind" className="block text-xs font-semibold text-forest mb-1">
            نوع آیتم
          </label>
          <select
            id="ed-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as ItemKind)}
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          >
            {(Object.keys(KIND_LABELS) as ItemKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ed-cat" className="block text-xs font-semibold text-forest mb-1">
            دسته‌بندی
          </label>
          <select
            id="ed-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as ItemCategory)}
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          >
            {(Object.keys(CATEGORY_LABELS) as ItemCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ed-sku" className="block text-xs font-semibold text-forest mb-1">
            کد کالا / سرویس (SKU)
          </label>
          <input
            id="ed-sku"
            type="text"
            dir="ltr"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ed-title" className="block text-xs font-semibold text-forest mb-1">
            عنوان فارسی <span aria-hidden="true">*</span>
          </label>
          <input
            id="ed-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          />
        </div>
        <div>
          <label htmlFor="ed-slug" className="block text-xs font-semibold text-forest mb-1">
            نامک نشانی (Slug)
          </label>
          <input
            id="ed-slug"
            type="text"
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="zafaraniyeh-bbq-pack"
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
          />
        </div>
      </div>

      <div>
        <label htmlFor="ed-subtitle" className="block text-xs font-semibold text-forest mb-1">
          توضیح کوتاه زیر عنوان
        </label>
        <input
          id="ed-subtitle"
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
        />
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="ed-price" className="block text-xs font-semibold text-forest mb-1">
            قیمت (تومان) <span aria-hidden="true">*</span>
          </label>
          <input
            id="ed-price"
            type="text"
            inputMode="numeric"
            required
            dir="ltr"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
          />
        </div>
        <div>
          <label htmlFor="ed-unit" className="block text-xs font-semibold text-forest mb-1">
            واحد فروش / سرویس
          </label>
          <input
            id="ed-unit"
            type="text"
            value={unitLabel}
            onChange={(e) => setUnitLabel(e.target.value)}
            placeholder="مثلاً بسته، نوبت سرویس، ساعت"
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          />
        </div>
        <div>
          <label htmlFor="ed-eta" className="block text-xs font-semibold text-forest mb-1">
            زمان تحویل یا اعزام
          </label>
          <input
            id="ed-eta"
            type="text"
            value={deliveryEstimate}
            onChange={(e) => setDeliveryEstimate(e.target.value)}
            className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ed-desc" className="block text-xs font-semibold text-forest mb-1">
            توضیحات کامل
          </label>
          <textarea
            id="ed-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          />
        </div>
        <div>
          <label htmlFor="ed-inc" className="block text-xs font-semibold text-forest mb-1">
            اقلام شامل‌شده / مراحل سرویس (هر مورد در یک خط)
          </label>
          <textarea
            id="ed-inc"
            rows={4}
            value={includesText}
            onChange={(e) => setIncludesText(e.target.value)}
            className="w-full p-3 bg-ivory border border-forest/20 rounded-sm text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="ed-zone" className="block text-xs font-semibold text-forest mb-1">
          نکته تحویل در شهرک زعفرانیه
        </label>
        <input
          id="ed-zone"
          type="text"
          value={zoneNote}
          onChange={(e) => setZoneNote(e.target.value)}
          className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
        />
      </div>

      {/* Images */}
      <div className="space-y-3 p-4 bg-ivory border border-forest/12 rounded-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-forest">تصاویر محصول یا سرویس</span>
          <label
            aria-busy={uploading}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-forest text-ivory-light rounded-md focus-within:ring-2 focus-within:ring-gold focus-within:ring-offset-2 whitespace-nowrap shrink-0 transition-opacity ${
              uploading ? 'opacity-75 cursor-wait' : 'cursor-pointer hover:bg-forest-dark'
            }`}
          >
            {uploading ? (
              <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{uploading ? 'در حال آپلود تصویر...' : 'آپلود تصویر'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {uploading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 px-3 py-2 bg-gold/10 border border-gold/30 rounded-md text-xs font-semibold text-forest"
          >
            <Loader2 className="size-4 text-gold-dark animate-spin shrink-0" aria-hidden="true" />
            <span>در حال فشرده‌سازی و آپلود تصویر روی سرور... لطفاً چند لحظه صبر کنید.</span>
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="url"
            dir="ltr"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="https://... یا /images/..."
            className="flex-1 min-h-10 px-3 bg-ivory-light border border-forest/20 rounded-md text-xs text-left"
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="px-4 min-h-10 border border-forest/25 text-forest text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            افزودن آدرس
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          {uploading && (
            <div
              aria-hidden="true"
              className="w-24 h-20 rounded-md border border-dashed border-gold/60 bg-ivory-light flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-gold-dark animate-pulse"
            >
              <Loader2 className="size-4 animate-spin" />
              <span>آپلود...</span>
            </div>
          )}
          {images.map((url, idx) => (
            <div
              key={url + idx}
              className="relative w-24 h-20 rounded-sm overflow-hidden border border-forest/15 bg-ivory-light"
            >
              <img src={url} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="حذف تصویر"
                className="absolute top-1 left-1 p-1 bg-charcoal/80 text-white rounded-sm cursor-pointer"
              >
                <Trash2 className="size-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <label className="inline-flex items-center gap-2 text-sm text-forest cursor-pointer">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="accent-forest size-4"
          />
          <span>نمایش در بخش منتخب صفحه اصلی</span>
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-forest cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="accent-forest size-4"
          />
          <span>موجود و قابل سفارش</span>
        </label>
      </div>

      {error && (
        <div role="status" className="p-3 rounded-sm bg-[#FCE8E6] text-[#B42318] text-xs font-medium">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-forest/10">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 px-4 border border-forest/20 text-forest text-sm font-medium rounded-sm cursor-pointer"
        >
          انصراف
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 px-6 inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-ivory-light text-sm font-bold rounded-sm cursor-pointer disabled:opacity-60"
        >
          <Save className="size-4" aria-hidden="true" />
          {saving ? 'در حال ذخیره...' : 'ذخیره در کاتالوگ'}
        </button>
      </div>
    </form>
  )
}
