import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import { CatalogCard } from '../components/CatalogCard'
import { useCatalog } from '../context/CatalogContext'
import {
  CATEGORY_LABELS,
  DEPARTMENTS,
  DepartmentId,
  ItemCategory,
  ItemKind,
  KIND_LABELS,
} from '../types/catalog'
import { toPersianDigits } from '../utils/format'

interface CatalogPageProps {
  defaultKind?: ItemKind | 'all'
  departmentId?: DepartmentId
}

type SortOption = 'featured' | 'price_asc' | 'price_desc'

export function CatalogPage({
  defaultKind = 'all',
  departmentId,
}: CatalogPageProps) {
  const { items, loading } = useCatalog()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeDepartment = departmentId
    ? DEPARTMENTS.find((d) => d.id === departmentId)
    : undefined

  const initialQuery = searchParams.get('q') || ''
  const initialCategory =
    (searchParams.get('category') as ItemCategory | 'all' | null) || 'all'

  const [query, setQuery] = useState(initialQuery)
  const [kindFilter, setKindFilter] = useState<ItemKind | 'all'>(
    activeDepartment?.kind ?? defaultKind,
  )
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'all'>(
    initialCategory,
  )
  const [sortBy, setSortBy] = useState<SortOption>('featured')

  useEffect(() => {
    setQuery(searchParams.get('q') || '')
    setCategoryFilter(
      (searchParams.get('category') as ItemCategory | 'all' | null) || 'all',
    )
    setKindFilter(activeDepartment?.kind ?? defaultKind)
  }, [departmentId, defaultKind, activeDepartment?.kind, searchParams])

  const departmentCategories = useMemo(() => {
    if (activeDepartment) return activeDepartment.categories
    return Object.keys(CATEGORY_LABELS) as ItemCategory[]
  }, [activeDepartment])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = items.filter((item) => {
      if (activeDepartment) {
        if (!activeDepartment.categories.includes(item.category)) return false
        if (activeDepartment.kind && item.kind !== activeDepartment.kind) return false
      } else if (kindFilter !== 'all' && item.kind !== kindFilter) {
        return false
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.priceToman - b.priceToman
      if (sortBy === 'price_desc') return b.priceToman - a.priceToman
      if (a.featured !== b.featured) return a.featured ? -1 : 1
      return b.createdAt.localeCompare(a.createdAt)
    })
  }, [activeDepartment, categoryFilter, items, kindFilter, query, sortBy])

  const headingTitle = activeDepartment
    ? activeDepartment.label
    : kindFilter === 'product'
      ? 'فروشگاه کالاها و اقلام مصرفی باغ‌ویلا'
      : kindFilter === 'service'
        ? 'خدمات تخصصی در محل باغ‌ویلاهای زعفرانیه'
        : 'کاتالوگ کامل کالاها و خدمات زیگورات شاپ'

  const headingKicker = activeDepartment
    ? activeDepartment.kicker
    : 'پوشش غرب کرج، کردان، تهراندشت، سهیلیه و زعفرانیه'

  const headingDesc = activeDepartment
    ? activeDepartment.description
    : 'اقلام مورد نیاز خود را به سبد خرید اضافه کنید یا زمان اعزام تیم خدماتی را مشخص نمایید تا در کوتاه‌ترین زمان به باغ‌ویلای شما برسد.'

  const handleCategoryChange = (cat: ItemCategory | 'all') => {
    setCategoryFilter(cat)
    const next = new URLSearchParams(searchParams)
    if (cat === 'all') {
      next.delete('category')
    } else {
      next.set('category', cat)
    }
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-7">
      {/* Department Switcher Tabs */}
      <nav
        aria-label="بخش‌های فروشگاه"
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        <Link
          to="/catalog"
          className={`min-h-10 px-3.5 inline-flex items-center text-xs sm:text-sm font-semibold rounded-md border whitespace-nowrap transition-colors shrink-0 ${
            !activeDepartment && kindFilter === 'all'
              ? 'bg-forest text-ivory-light border-forest'
              : 'bg-ivory-light text-forest border-forest/15 hover:border-forest/40'
          }`}
        >
          همه بخش‌ها
        </Link>
        {DEPARTMENTS.map((dept) => {
          const isCurrent = activeDepartment?.id === dept.id
          return (
            <Link
              key={dept.id}
              to={dept.path}
              className={`min-h-10 px-3.5 inline-flex items-center text-xs sm:text-sm font-semibold rounded-md border whitespace-nowrap transition-colors shrink-0 ${
                isCurrent
                  ? 'bg-gold text-ivory-light border-gold'
                  : 'bg-ivory-light text-forest border-forest/15 hover:border-gold'
              }`}
            >
              {dept.label}
            </Link>
          )
        })}
      </nav>

      <header className="space-y-2.5 border-b border-forest/12 pb-6">
        <p className="text-xs font-bold text-gold-dark">{headingKicker}</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-forest">
          {headingTitle}
        </h1>
        <p className="text-sm text-charcoal-muted max-w-2xl leading-7">
          {headingDesc}
        </p>
      </header>

      <search className="bg-ivory-light border border-forest/12 rounded-md p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12 items-center">
          <div className={`${activeDepartment ? 'md:col-span-8' : 'md:col-span-5'} relative`}>
            <label htmlFor="catalog-search" className="visually-hidden">
              جستجو در محصولات و خدمات
            </label>
            <Search
              className="size-4 text-charcoal-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={
                activeDepartment
                  ? `جستجو در ${activeDepartment.label}...`
                  : 'جستجوی نام کالا، خدمت یا کد...'
              }
              className="w-full min-h-11 pr-10 pl-3 bg-ivory border border-forest/15 rounded-md text-sm"
            />
          </div>

          {!activeDepartment && (
            <div className="md:col-span-4 flex flex-wrap gap-2">
              {(['all', 'product', 'service'] as const).map((kind) => {
                const active = kindFilter === kind
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setKindFilter(kind)}
                    className={`min-h-11 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-forest text-ivory-light border-forest'
                        : 'bg-ivory text-forest border-forest/15 hover:border-forest/40'
                    }`}
                  >
                    {kind === 'all' ? 'همه موارد' : KIND_LABELS[kind]}
                  </button>
                )
              })}
            </div>
          )}

          <div className={`${activeDepartment ? 'md:col-span-4' : 'md:col-span-3'} flex items-center gap-2`}>
            <SlidersHorizontal
              className="size-4 text-gold-dark shrink-0"
              aria-hidden="true"
            />
            <label htmlFor="catalog-sort" className="visually-hidden">
              مرتب‌سازی
            </label>
            <div className="relative flex-1">
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="zigurat-select w-full h-11 pr-3 pl-9 bg-ivory border border-forest/15 rounded-md text-sm text-forest cursor-pointer"
              >
                <option value="featured">پیشنهادی زیگورات</option>
                <option value="price_asc">ارزان‌ترین قیمت</option>
                <option value="price_desc">گران‌ترین قیمت</option>
              </select>
              <ChevronDown
                className="size-4 text-charcoal-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {departmentCategories.length > 1 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-forest/10">
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === 'all'
                  ? 'bg-gold text-ivory-light border-gold'
                  : 'bg-ivory text-charcoal-muted border-forest/12 hover:text-forest'
              }`}
            >
              همه زیرمجموعه‌ها
            </button>
            {departmentCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-gold text-ivory-light border-gold'
                    : 'bg-ivory text-charcoal-muted border-forest/12 hover:text-forest'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        )}
      </search>

      <div className="flex items-center justify-between text-xs sm:text-sm text-charcoal-muted">
        <span>
          {loading
            ? 'در حال بارگذاری...'
            : `${toPersianDigits(filteredItems.length)} مورد یافت شد`}
        </span>
      </div>

      {filteredItems.length === 0 ? (
        <div className="p-12 text-center bg-ivory-light border border-forest/12 rounded-md space-y-3">
          <p className="text-base font-bold text-forest">
            موردی مطابق فیلتر انتخابی پیدا نشد.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setKindFilter(activeDepartment?.kind ?? 'all')
              handleCategoryChange('all')
            }}
            className="px-5 py-2.5 text-sm font-semibold bg-forest text-ivory-light rounded-md cursor-pointer"
          >
            نمایش تمام اقلام این بخش
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => (
            <CatalogCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
