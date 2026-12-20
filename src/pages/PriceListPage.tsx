import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import RubberSegment from '../components/farsify/rubber-segment'
import {
  CATEGORY_LABELS,
  ItemCategory,
  SUPERMARKET_CATEGORIES,
} from '../types/catalog'
import { formatToman, toPersianDigits } from '../utils/format'

type ScopeFilter = 'supermarket' | 'all' | 'services'

export function PriceListPage() {
  const { items } = useCatalog()
  const { entries, addToCart, updateQuantity, openDrawer } = useCart()

  const [scope, setScope] = useState<ScopeFilter>('supermarket')
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'all'>('all')
  const [query, setQuery] = useState('')

  const todayFa = useMemo(
    () =>
      new Intl.DateTimeFormat('fa-IR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date()),
    [],
  )

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (scope === 'supermarket' && !SUPERMARKET_CATEGORIES.includes(item.category)) {
        return false
      }
      if (scope === 'services' && item.kind !== 'service') {
        return false
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false
      }
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.unitLabel.toLowerCase().includes(q)
      )
    })
  }, [categoryFilter, items, query, scope])

  const availableCategories = useMemo(() => {
    const allCats = Object.keys(CATEGORY_LABELS) as ItemCategory[]
    if (scope === 'supermarket') return SUPERMARKET_CATEGORIES
    if (scope === 'services') {
      return allCats.filter((c) => !SUPERMARKET_CATEGORIES.includes(c))
    }
    return allCats
  }, [scope])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-forest/12 pb-6">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-forest/8 text-forest text-xs font-bold">
            <CalendarCheck className="size-4 text-gold-dark" aria-hidden="true" />
            <span>به‌روزرسانی قیمت‌ها: {todayFa}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest">
            لیست قیمت روز اقلام سوپرمارکتی و خدمات ویلا
          </h1>
          <p className="text-sm text-charcoal-muted max-w-2xl leading-7">
            نرخ روز اقلام اساسی، لبنیات، پروتئین، نوشیدنی، شوینده و بسته‌های ویلایی در
            زیگورات شاپ (زعفرانیه کرج). هر ردیف را می‌توانید مستقیم به سبد سفارش اضافه کنید.
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 sm:flex-none min-h-11 px-3.5 sm:px-4 inline-flex items-center justify-center gap-1.5 border border-forest/20 bg-ivory-light text-forest hover:bg-ivory text-xs sm:text-sm font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="size-4 shrink-0" aria-hidden="true" />
            چاپ لیست قیمت
          </button>
          <button
            type="button"
            onClick={openDrawer}
            className="flex-1 sm:flex-none min-h-11 px-3.5 sm:px-4 inline-flex items-center justify-center gap-1.5 bg-forest text-ivory-light hover:bg-forest-dark text-xs sm:text-sm font-bold rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
            تکمیل سفارش
          </button>
        </div>
      </header>

      <search className="bg-ivory-light border border-forest/12 rounded-sm p-4 space-y-4 print:hidden">
        <div className="grid gap-3 md:grid-cols-12 items-center">
          <div className="md:col-span-5 relative">
            <label htmlFor="price-list-search" className="visually-hidden">
              جستجو در لیست قیمت روز
            </label>
            <Search
              className="size-4 text-charcoal-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="price-list-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="جستجو در لیست قیمت: برنج، روغن، شیر، مرغ، رب..."
              className="w-full min-h-11 pr-10 pl-3 bg-ivory border border-forest/15 rounded-sm text-sm"
            />
          </div>

          <div className="md:col-span-7 flex flex-wrap items-center justify-start md:justify-end">
            <RubberSegment
              items={[
                { value: 'supermarket', label: 'سوپرمارکت' },
                { value: 'all', label: 'کل لیست' },
                { value: 'services', label: 'خدمات ویلا' },
              ]}
              value={scope}
              onChange={(val) => {
                setScope(val as ScopeFilter)
                setCategoryFilter('all')
              }}
              size="lg"
              radius={8}
              trackColor="#E8ECE7"
              thumbColor="#0F4C3A"
              textColor="#1A231F"
              activeTextColor="#FFFFFF"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-forest/10">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-gold text-ivory-light border-gold'
                : 'bg-ivory text-charcoal-muted border-forest/12 hover:text-forest'
            }`}
          >
            همه گروه‌ها
          </button>
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-gold text-ivory-light border-gold'
                  : 'bg-ivory text-charcoal-muted border-forest/12 hover:text-forest'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </search>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="daily-price-table-caption"
        className="price-table-wrapper bg-ivory-light border border-forest/15 rounded-sm shadow-sm"
      >
        <table className="price-table text-right">
          <caption
            id="daily-price-table-caption"
            className="text-right px-4 py-3 text-xs sm:text-sm font-bold text-forest bg-ivory border-b border-forest/12"
          >
            جدول نرخ روز زیگورات شاپ — {todayFa} ({toPersianDigits(filteredRows.length)} قلم)
          </caption>
          <thead className="bg-forest text-ivory-light text-xs font-bold">
            <tr>
              <th scope="col" className="px-4 py-3.5">
                نام کالا / خدمت
              </th>
              <th scope="col" className="px-3 py-3.5">
                کد
              </th>
              <th scope="col" className="px-3 py-3.5">
                دسته‌بندی
              </th>
              <th scope="col" className="px-3 py-3.5">
                وزن / واحد
              </th>
              <th scope="col" className="px-3 py-3.5">
                قیمت امروز
              </th>
              <th scope="col" className="px-4 py-3.5 print:hidden">
                افزودن به سبد
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10 text-xs sm:text-sm">
            {filteredRows.map((item) => {
              const cartEntry = entries.find((e) => e.item.id === item.id)
              return (
                <tr key={item.id} className="hover:bg-ivory/70 transition-colors">
                  <th scope="row" className="px-4 py-3.5 font-bold text-forest">
                    <Link
                      to={`/items/${item.slug}`}
                      className="hover:text-gold-dark transition-colors"
                    >
                      {item.title}
                    </Link>
                  </th>
                  <td
                    data-col="sku"
                    className="px-3 py-3.5 text-xs text-charcoal-muted"
                  >
                    <span dir="ltr" className="font-mono inline-block">
                      {item.sku}
                    </span>
                  </td>
                  <td data-col="cat" className="px-3 py-3.5">
                    <span className="inline-block px-2 py-0.5 text-[11px] font-semibold rounded-sm bg-forest/8 text-forest">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </td>
                  <td data-col="unit" className="px-3 py-3.5 text-charcoal">
                    {item.unitLabel}
                  </td>
                  <td
                    data-col="price"
                    className="px-3 py-3.5 font-extrabold text-forest whitespace-nowrap tabular-nums"
                  >
                    {formatToman(item.priceToman)}
                  </td>
                  <td data-col="action" className="px-4 py-3.5 print:hidden">
                    {cartEntry ? (
                      <div className="inline-flex items-center border border-forest/20 rounded-sm bg-ivory">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, cartEntry.quantity + 1)}
                          aria-label={`افزایش تعداد ${item.title}`}
                          className="w-9 h-9 inline-flex items-center justify-center text-forest cursor-pointer"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-forest">
                          {toPersianDigits(cartEntry.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, cartEntry.quantity - 1)}
                          aria-label={`کاهش تعداد ${item.title}`}
                          className="w-9 h-9 inline-flex items-center justify-center text-forest cursor-pointer"
                        >
                          <Minus className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!item.inStock}
                        onClick={() => addToCart(item, 1, false)}
                        className="min-h-9 px-3.5 py-1.5 inline-flex items-center gap-1.5 bg-gold hover:bg-gold-dark text-ivory-light text-xs font-bold rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <ShoppingBag className="size-3.5" aria-hidden="true" />
                        افزودن
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-charcoal-muted leading-6">
        توجه: قیمت‌های درج‌شده بر اساس نرخ روز بازار ایران در آذر ۱۴۰۵ تنظیم شده‌اند و تسویه
        اقلام وزنی (مانند مرغ و گوشت تازه) بر اساس وزن دقیق باسکول هنگام تحویل در شهرک
        زعفرانیه انجام می‌شود.
      </p>
    </div>
  )
}
