import { Link } from 'react-router-dom'
import { Clock, Minus, Plus, ShoppingBag, Wrench } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { CATEGORY_LABELS, CatalogItem } from '../types/catalog'
import { formatToman, toPersianDigits } from '../utils/format'

interface CatalogCardProps {
  item: CatalogItem
}

export function CatalogCard({ item }: CatalogCardProps) {
  const { entries, addToCart, updateQuantity } = useCart()
  const cartEntry = entries.find((entry) => entry.item.id === item.id)
  const isService = item.kind === 'service'
  const coverImage = item.images[0] || '/images/hero-villa-lifestyle.webp'

  return (
    <article className="group h-full bg-ivory-light border border-forest/12 hover:border-forest/28 rounded-md overflow-hidden flex flex-col transition-all hover:shadow-xl">
      <Link
        to={`/items/${item.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-ivory"
      >
        <img
          src={coverImage}
          alt={item.title}
          width={800}
          height={600}
          loading="lazy"
          className="w-full h-full object-cover editorial-image-zoom"
        />
        <div className="absolute top-3 right-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2.5 py-1 text-[11px] font-bold rounded-sm shadow-xs ${
              isService
                ? 'bg-forest text-ivory-light'
                : 'bg-gold text-ivory-light'
            }`}
          >
            {isService ? 'خدمات در محل' : 'سوپرمارکت / ویلا'}
          </span>
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded-sm bg-ivory-light/95 text-forest shadow-xs">
            {CATEGORY_LABELS[item.category]}
          </span>
        </div>

        {!item.inStock && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 text-[11px] font-semibold rounded-sm bg-charcoal/85 text-ivory-light">
            ناموجود موقت
          </span>
        )}
      </Link>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-charcoal-muted">
            <span className="inline-flex items-center gap-1.5 font-medium min-w-0">
              <Clock className="size-3.5 text-gold-dark shrink-0" aria-hidden="true" />
              <span className="truncate">{item.deliveryEstimate}</span>
            </span>
            <span dir="ltr" className="text-[11px] font-mono text-forest/65 shrink-0">
              {item.sku}
            </span>
          </div>

          <h3 className="text-base font-bold text-forest leading-snug line-clamp-2 min-h-[2.75rem]">
            <Link
              to={`/items/${item.slug}`}
              className="hover:text-gold-dark transition-colors"
            >
              {item.title}
            </Link>
          </h3>

          <p className="text-xs text-charcoal-muted leading-6 line-clamp-2 min-h-[2.75rem]">
            {item.subtitle}
          </p>
        </div>

        <div className="pt-3 border-t border-forest/10 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm sm:text-[15px] font-extrabold text-forest tabular-nums whitespace-nowrap">
                {formatToman(item.priceToman)}
              </div>
              <div className="text-[11px] text-charcoal-muted truncate">{item.unitLabel}</div>
            </div>
            <Link
              to={`/items/${item.slug}`}
              className="text-xs font-bold text-forest/80 hover:text-gold-dark transition-colors shrink-0 whitespace-nowrap"
            >
              جزئیات ←
            </Link>
          </div>

          {cartEntry ? (
            <div className="flex items-center justify-between gap-2 bg-ivory border border-forest/20 rounded-md p-1">
              <button
                type="button"
                onClick={() => updateQuantity(item.id, cartEntry.quantity + 1)}
                aria-label={`افزایش تعداد ${item.title}`}
                className="min-w-10 min-h-10 inline-flex items-center justify-center bg-forest text-ivory-light rounded-sm hover:bg-forest-dark transition-colors cursor-pointer"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
              <span className="text-xs sm:text-sm font-bold text-forest tabular-nums whitespace-nowrap">
                {toPersianDigits(cartEntry.quantity)} عدد در سبد
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(item.id, cartEntry.quantity - 1)}
                aria-label={`کاهش تعداد ${item.title}`}
                className="min-w-10 min-h-10 inline-flex items-center justify-center border border-forest/20 bg-ivory-light text-forest rounded-sm hover:bg-ivory transition-colors cursor-pointer"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!item.inStock}
              onClick={() => addToCart(item, 1, false)}
              className={`w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer ${
                isService
                  ? 'bg-forest hover:bg-forest-dark text-ivory-light'
                  : 'bg-gold hover:bg-gold-dark text-ivory-light'
              }`}
            >
              {isService ? (
                <>
                  <Wrench className="size-4" aria-hidden="true" />
                  افزودن به سبد رزرو
                </>
              ) : (
                <>
                  <ShoppingBag className="size-4" aria-hidden="true" />
                  افزودن به سبد خرید
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
