import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Wrench,
} from 'lucide-react'
import { CatalogCard } from '../components/CatalogCard'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useSiteConfig } from '../context/SiteConfigContext'
import { trackEvent } from '../services/analytics'
import { CATEGORY_LABELS, KIND_LABELS } from '../types/catalog'
import { formatToman, toPersianDigits } from '../utils/format'

export function ItemDetailPage() {
  const { slug = '' } = useParams()
  const { items, getItemBySlug } = useCatalog()
  const { addToCart } = useCart()
  const { contact } = useSiteConfig()

  const item = getItemBySlug(slug)
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setSelectedImageIdx(0)
    setQty(1)
    if (item) {
      trackEvent(item.id, 'view')
    }
  }, [item])

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-forest">
          کالا یا سرویس مورد نظر یافت نشد
        </h1>
        <p className="text-sm text-charcoal-muted">
          ممکن است این آیتم به‌روزرسانی شده یا از کاتالوگ خارج شده باشد.
        </p>
        <Link
          to="/catalog"
          className="inline-flex px-6 py-3 text-sm font-semibold bg-forest text-ivory-light rounded-sm"
        >
          بازگشت به فروشگاه
        </Link>
      </div>
    )
  }

  const images =
    item.images.length > 0 ? item.images : ['/images/hero-villa-lifestyle.webp']
  const mainImage = images[selectedImageIdx] || images[0]
  const isService = item.kind === 'service'

  const related = items
    .filter((other) => other.id !== item.id && other.category === item.category)
    .slice(0, 4)

  const whatsappText = encodeURIComponent(
    `سلام، درباره "${item.title}" (کد ${item.sku}) در زیگورات شاپ سوال یا سفارش فوری دارم.`,
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      <nav aria-label="مسیر صفحه" className="flex items-center gap-2 text-xs text-charcoal-muted">
        <Link to="/" className="hover:text-forest">
          صفحه اصلی
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden="true" />
        <Link
          to={isService ? '/services' : '/shop'}
          className="hover:text-forest"
        >
          {KIND_LABELS[item.kind]}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden="true" />
        <span className="text-forest font-semibold truncate">{item.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] overflow-hidden rounded-sm border border-forest/15 bg-ivory-light">
            <img
              src={mainImage}
              alt={item.title}
              width={1000}
              height={750}
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((imgUrl, idx) => (
                <button
                  key={imgUrl + idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-20 h-16 rounded-sm overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === selectedImageIdx
                      ? 'border-gold'
                      : 'border-forest/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${item.title} - تصویر ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Add to Cart */}
        <div className="lg:col-span-6 bg-ivory-light border border-forest/12 rounded-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 text-xs font-semibold rounded-sm ${
                  isService
                    ? 'bg-forest text-ivory-light'
                    : 'bg-gold text-ivory-light'
                }`}
              >
                {KIND_LABELS[item.kind]}
              </span>
              <span className="px-3 py-1 text-xs font-medium rounded-sm bg-ivory border border-forest/15 text-forest">
                {CATEGORY_LABELS[item.category]}
              </span>
            </div>
            <span dir="ltr" className="text-xs font-mono text-charcoal-muted">
              SKU: {item.sku}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest leading-tight">
              {item.title}
            </h1>
            <p className="text-sm sm:text-base text-charcoal-muted leading-7">
              {item.subtitle}
            </p>
          </div>

          <div className="p-4 bg-ivory border border-forest/12 rounded-sm flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-forest tabular-nums whitespace-nowrap">
                {formatToman(item.priceToman)}
              </div>
              <div className="text-xs text-charcoal-muted mt-0.5">
                {item.unitLabel}
              </div>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-ivory-light border border-forest/15 text-xs font-semibold text-forest">
              <Clock className="size-4 text-gold-dark" aria-hidden="true" />
              <span>{item.deliveryEstimate}</span>
            </div>
          </div>

          <p className="text-sm leading-8 text-charcoal">{item.description}</p>

          {item.includes.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-forest">
                {isService ? 'موارد شامل‌شده در این سرویس:' : 'اقلام و مشخصات بسته:'}
              </h2>
              <ul className="space-y-2">
                {item.includes.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2.5 text-sm text-charcoal-muted"
                  >
                    <CheckCircle2
                      className="size-4 text-forest shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.zoneNote && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-sm bg-forest/6 border border-forest/15 text-xs sm:text-sm text-forest">
              <MapPin className="size-4 text-gold-dark shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item.zoneNote}</span>
            </div>
          )}

          <div className="pt-2 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="inline-flex items-center justify-between sm:justify-start border border-forest/25 rounded-md bg-ivory">
                <button
                  type="button"
                  onClick={() => setQty((prev) => prev + 1)}
                  aria-label="افزایش تعداد"
                  className="min-w-11 min-h-12 inline-flex items-center justify-center text-forest hover:bg-ivory-light cursor-pointer"
                >
                  <Plus className="size-4" aria-hidden="true" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-forest">
                  {toPersianDigits(qty)}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  aria-label="کاهش تعداد"
                  className="min-w-11 min-h-12 inline-flex items-center justify-center text-forest hover:bg-ivory-light cursor-pointer"
                >
                  <Minus className="size-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                disabled={!item.inStock}
                onClick={() => addToCart(item, qty, true)}
                className="w-full sm:flex-1 min-h-12 px-6 inline-flex items-center justify-center gap-2 bg-forest text-ivory-light hover:bg-forest-dark disabled:opacity-50 font-bold text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {isService ? (
                  <>
                    <Wrench className="size-4 shrink-0" aria-hidden="true" />
                    ثبت در سبد رزرو
                  </>
                ) : (
                  <>
                    <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
                    افزودن به سبد خرید
                  </>
                )}
              </button>
            </div>

            <a
              href={`${contact.whatsappHref}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent(item.id, 'whatsapp_click')}
              className="w-full min-h-11 px-4 inline-flex items-center justify-center gap-2 border border-forest/25 text-forest hover:bg-ivory font-semibold text-xs sm:text-sm rounded-sm transition-colors"
            >
              <MessageCircle className="size-4 text-[#25D366]" aria-hidden="true" />
              سفارش فوری یا استعلام در واتساپ
            </a>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-forest/10">
          <h2 className="text-xl font-extrabold text-forest">
            سایر موارد مرتبط برای ویلای شما
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((other) => (
              <CatalogCard key={other.id} item={other} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
