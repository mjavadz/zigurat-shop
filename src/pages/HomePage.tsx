import { FormEvent, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Beef,
  CalendarCheck,
  Coffee,
  CupSoda,
  Flame,
  MapPin,
  Milk,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  SprayCan,
  Trees,
  Tv,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react'
import { CatalogCard } from '../components/CatalogCard'
import { VisionManifestoSection } from '../components/VisionManifestoSection'
import { ZafaraniehCoverageSection } from '../components/ZafaraniehCoverageSection'
import Counter from '../components/farsify/counter'
import RubberSegment from '../components/farsify/rubber-segment'
import SpotlightCard from '../components/farsify/spotlight-card'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useSiteConfig } from '../context/SiteConfigContext'
import {
  CATEGORY_LABELS,
  DEPARTMENTS,
  DepartmentId,
  ItemCategory,
  SUPERMARKET_CATEGORIES,
} from '../types/catalog'
import { formatToman, toPersianDigits } from '../utils/format'

interface HomePageProps {
  onOpenConcierge: () => void
}

const CATEGORY_CARDS: Array<{
  category: ItemCategory
  subtitle: string
  icon: typeof Flame
}> = [
  {
    category: 'supermarket_pantry',
    subtitle: 'برنج ایرانی، روغن، چای، شکر، رب و حبوبات',
    icon: ShoppingBasket,
  },
  {
    category: 'supermarket_dairy',
    subtitle: 'شیر، ماست، پنیر، کره و تخم‌مرغ تازه',
    icon: Milk,
  },
  {
    category: 'supermarket_protein',
    subtitle: 'مرغ تازه، فیله، گوشت گوسفندی و گوساله',
    icon: Beef,
  },
  {
    category: 'supermarket_beverages',
    subtitle: 'نوشابه، دوغ، آب معدنی و تنقلات دورهمی',
    icon: CupSoda,
  },
  {
    category: 'supermarket_hygiene',
    subtitle: 'دستمال کاغذی، مایع ظرفشویی و شوینده',
    icon: SprayCan,
  },
  {
    category: 'bbq_fire',
    subtitle: 'هیزم خشک بلوط، ذغال کبابی و آتش‌دان',
    icon: Flame,
  },
  {
    category: 'pool_spa',
    subtitle: 'کلر، تست آب و سرویس کامل استخر',
    icon: Waves,
  },
  {
    category: 'garden_care',
    subtitle: 'باغبانی، نظافت پیش از ورود و تشریفات',
    icon: Trees,
  },
]

function DepartmentCardIcon({ id }: { id: DepartmentId }) {
  switch (id) {
    case 'supermarket':
      return <ShoppingBasket className="size-6" aria-hidden="true" />
    case 'home-appliances':
      return <Tv className="size-6" aria-hidden="true" />
    case 'cafe-restaurant':
      return <Coffee className="size-6" aria-hidden="true" />
    case 'bbq-villa':
      return <Flame className="size-6" aria-hidden="true" />
    case 'services':
      return <Wrench className="size-6" aria-hidden="true" />
  }
}

function WhyUsIcon({ icon }: { icon: 'zap' | 'shield' | 'sparkles' | 'map' }) {
  switch (icon) {
    case 'zap':
      return <Zap className="size-5 text-gold-dark" aria-hidden="true" />
    case 'shield':
      return <ShieldCheck className="size-5 text-gold-dark" aria-hidden="true" />
    case 'sparkles':
      return <Sparkles className="size-5 text-gold-dark" aria-hidden="true" />
    case 'map':
      return <MapPin className="size-5 text-gold-dark" aria-hidden="true" />
  }
}

export function HomePage({ onOpenConcierge }: HomePageProps) {
  const { hero, whyUs } = useSiteConfig()
  const { items } = useCatalog()
  const { addToCart } = useCart()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [previewTab, setPreviewTab] = useState<'supermarket' | 'services'>('supermarket')

  const todayFa = useMemo(
    () =>
      new Intl.DateTimeFormat('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date()),
    [],
  )

  const featuredProducts = items
    .filter((item) => item.kind === 'product' && item.featured)
    .slice(0, 4)

  const supermarketPreview = items
    .filter((item) => SUPERMARKET_CATEGORIES.includes(item.category))
    .slice(0, 10)

  const servicesPreview = items.filter((item) => item.kind === 'service')

  const activePriceRows =
    previewTab === 'supermarket' ? supermarketPreview : servicesPreview

  const featuredServices = items
    .filter((item) => item.kind === 'service' && item.featured)
    .slice(0, 4)

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault()
    const q = searchTerm.trim()
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog')
  }

  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-forest-dark text-ivory">
        <div className="absolute inset-0">
          <img
            src={hero.imageUrl}
            alt="محوطه باغ‌ویلا در زعفرانیه کرج"
            width={1600}
            height={900}
            fetchPriority="high"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-dark via-forest-dark/70 to-forest-dark/45" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 lg:py-24">
          <div className="max-w-3xl space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-ivory-light/12 border border-gold/40 text-[11px] sm:text-sm font-medium text-ivory backdrop-blur-sm">
              <MapPin className="size-3.5 sm:size-4 text-gold shrink-0" aria-hidden="true" />
              <span>{hero.locationIndicator}</span>
            </div>

            <h1 className="text-[26px] sm:text-4xl lg:text-5xl font-extrabold leading-[1.3] sm:leading-tight text-ivory-light whitespace-pre-line">
              {hero.headline}
            </h1>

            <p className="text-sm sm:text-base lg:text-lg leading-8 text-ivory/85 max-w-2xl">
              {hero.supportingText}
            </p>

            {/* Quick Search */}
            <search>
              <form
                onSubmit={handleQuickSearch}
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl pt-1"
              >
                <label htmlFor="hero-search" className="visually-hidden">
                  جستجو در کالاها و خدمات ویلا
                </label>
                <div className="relative flex-1">
                  <Search
                    className="size-4 text-charcoal-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    name="q"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="جستجو: هیزم، برنج، استخر، نظافت..."
                    className="w-full min-h-12 pr-10 pl-4 bg-ivory-light text-charcoal placeholder:text-charcoal-muted/80 rounded-sm border border-transparent focus-visible:outline-2 focus-visible:outline-gold"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-12 px-6 bg-gold hover:bg-gold-dark text-ivory-light font-semibold text-sm rounded-sm transition-colors cursor-pointer shrink-0"
                >
                  جستجو
                </button>
              </form>
            </search>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
              <Link
                to="/shop"
                className="min-h-11 sm:min-h-12 px-5 sm:px-6 py-2.5 sm:py-3 inline-flex items-center justify-center bg-ivory-light text-forest hover:bg-ivory font-bold text-sm rounded-md transition-colors"
              >
                {hero.primaryCtaText}
              </Link>
              <Link
                to="/price-list"
                className="min-h-11 sm:min-h-12 px-5 sm:px-6 py-2.5 sm:py-3 inline-flex items-center justify-center bg-gold hover:bg-gold-dark text-ivory-light font-bold text-sm rounded-md transition-colors"
              >
                لیست قیمت روز سوپرمارکت
              </Link>
              <Link
                to="/services"
                className="min-h-11 sm:min-h-12 px-5 sm:px-6 py-2.5 sm:py-3 inline-flex items-center justify-center border border-ivory/40 text-ivory hover:bg-ivory/10 font-semibold text-sm rounded-md transition-colors"
              >
                {hero.secondaryCtaText}
              </Link>
              <button
                type="button"
                onClick={onOpenConcierge}
                className="min-h-10 sm:min-h-12 px-3 sm:px-5 py-2 sm:py-3 inline-flex items-center justify-center text-xs sm:text-sm font-medium text-ivory/90 hover:text-ivory underline underline-offset-4 transition-colors cursor-pointer"
              >
                نیاز فوری یا سفارشی دارید؟ تماس بگیرید
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-xl pt-4 border-t border-ivory/15 text-xs">
              <div className="bg-ivory-light/12 backdrop-blur-sm rounded-md p-2.5 sm:p-3.5 border border-ivory/20 text-center sm:text-right">
                <div className="text-sm sm:text-lg font-extrabold text-ivory-light tabular-nums inline-flex items-center justify-center sm:justify-start leading-tight overflow-hidden">
                  <Counter
                    value={items.length}
                    locale="fa-IR"
                    suffix="+"
                    fontSize="1em"
                    fade={0.15}
                  />
                  <span className="mr-1">قلم</span>
                </div>
                <div className="text-[10px] sm:text-xs text-ivory/85 mt-0.5 leading-snug">
                  کالا و خدمات
                </div>
              </div>
              <div className="bg-ivory-light/12 backdrop-blur-sm rounded-md p-2.5 sm:p-3.5 border border-ivory/20 text-center sm:text-right">
                <div className="text-sm sm:text-lg font-extrabold text-ivory-light whitespace-nowrap">
                  زیر ۶۰ دقیقه
                </div>
                <div className="text-[10px] sm:text-xs text-ivory/85 mt-0.5 leading-snug">
                  ارسال در زعفرانیه
                </div>
              </div>
              <div className="bg-ivory-light/12 backdrop-blur-sm rounded-md p-2.5 sm:p-3.5 border border-ivory/20 text-center sm:text-right">
                <div className="text-sm sm:text-lg font-extrabold text-ivory-light whitespace-nowrap">
                  پرداخت در محل
                </div>
                <div className="text-[10px] sm:text-xs text-ivory/85 mt-0.5 leading-snug">
                  کارت‌خوان سیار
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Departments Hub */}
      <section className="py-10 sm:py-12 bg-ivory-light border-b border-forest/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-gold-dark">بخش‌های تخصصی زیگورات شاپ</p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-forest mt-1">
                دسترسی سریع به دپارتمان‌های فروشگاه
              </h2>
            </div>
            <Link
              to="/catalog"
              className="text-xs sm:text-sm font-bold text-forest hover:text-gold-dark transition-colors shrink-0"
            >
              مشاهده همه کالاها و خدمات ←
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {DEPARTMENTS.map((dept) => {
              const count = items.filter((item) => {
                if (!dept.categories.includes(item.category)) return false
                if (dept.kind && item.kind !== dept.kind) return false
                return true
              }).length
              return (
                <Link
                  key={dept.id}
                  to={dept.path}
                  className="group p-4 bg-forest text-ivory-light rounded-md hover:bg-forest-dark transition-colors duration-200 flex flex-col justify-between gap-4 shadow-xs border border-transparent hover:border-gold/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-11 h-11 rounded-md bg-ivory-light/12 text-gold group-hover:bg-gold group-hover:text-ivory-light flex items-center justify-center transition-colors duration-200 shrink-0">
                      <DepartmentCardIcon id={dept.id} />
                    </span>
                    <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full bg-ivory-light/15 text-ivory tabular-nums whitespace-nowrap">
                      {toPersianDigits(count)} مورد
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-ivory-light">
                      {dept.label}
                    </h3>
                    <p className="text-[11px] text-ivory/75 mt-1 line-clamp-2 leading-5">
                      {dept.kicker}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Quick Category Strip */}
      <section className="py-10 sm:py-12 bg-ivory-light border-b border-forest/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-3.5">
            {CATEGORY_CARDS.map(({ category, subtitle, icon: Icon }) => {
              const count = items.filter((item) => item.category === category).length
              return (
                <Link
                  key={category}
                  to={`/catalog?category=${category}`}
                  className="group h-full p-3.5 sm:p-4 bg-ivory border border-forest/12 rounded-md hover:border-gold hover:bg-ivory-light transition-colors duration-200 flex flex-col justify-between gap-2.5 sm:gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-forest/10 text-forest group-hover:bg-forest group-hover:text-ivory-light flex items-center justify-center transition-colors shrink-0">
                      <Icon className="size-4 sm:size-5" aria-hidden="true" />
                    </span>
                    <span className="px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full bg-ivory-light border border-forest/12 text-forest/80 tabular-nums whitespace-nowrap">
                      {toPersianDigits(count)} قلم
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-bold text-forest leading-snug">
                      {CATEGORY_LABELS[category]}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-charcoal-muted leading-5 mt-1 line-clamp-2">
                      {subtitle}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-gold-dark">
                ارسال مستقیم از انبار زعفرانیه
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-forest">
                پکیج‌ها و اقلام منتخب باغ‌ویلا
              </h2>
              <p className="text-sm text-charcoal-muted">
                اقلام مصرفی پرکاربرد برای اقامت راحت آخر هفته و دورهمی‌های ویلا
              </p>
            </div>
            <Link
              to="/shop"
              className="text-sm font-bold text-forest hover:text-gold-dark transition-colors shrink-0"
            >
              مشاهده همه کالاها ←
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((item) => (
              <CatalogCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* Today's Iranian Supermarket & Service Price List Preview */}
      <section className="py-14 sm:py-16 bg-ivory border-t border-forest/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-gold-dark">
                <CalendarCheck className="size-4" aria-hidden="true" />
                <span>به‌روزرسانی امروز: {todayFa}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-forest">
                لیست قیمت روز اقلام سوپرمارکتی و خدمات ویلا
              </h2>
              <p className="text-sm text-charcoal-muted">
                نرخ روز کالاهای اساسی، لبنیات، پروتئین و تعرفه خدمات ویلایی با تحویل مستقیم در شهرک زعفرانیه
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <RubberSegment
                items={[
                  { value: 'supermarket', label: 'اقلام سوپرمارکتی' },
                  {
                    value: 'services',
                    label: `تعرفه خدمات (${toPersianDigits(servicesPreview.length)})`,
                  },
                ]}
                value={previewTab}
                onChange={(val) =>
                  setPreviewTab(val === 'services' ? 'services' : 'supermarket')
                }
                size="lg"
                radius={8}
                trackColor="#E8ECE7"
                thumbColor="#0F4C3A"
                textColor="#1A231F"
                activeTextColor="#FFFFFF"
              />
              <Link
                to="/price-list"
                className="w-full sm:w-auto min-h-11 px-5 py-2.5 inline-flex items-center justify-center bg-gold hover:bg-gold-dark text-ivory-light text-xs sm:text-sm font-bold rounded-md transition-colors shrink-0 whitespace-nowrap"
              >
                لیست کامل قیمت ←
              </Link>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="home-price-preview-caption"
            className="price-table-wrapper bg-ivory-light border border-forest/15 rounded-md shadow-xs"
          >
            <table className="price-table text-right">
              <caption id="home-price-preview-caption" className="visually-hidden">
                جدول خلاصه قیمت روز اقلام سوپرمارکتی و خدمات ویلا
              </caption>
              <thead className="bg-forest text-ivory-light text-xs font-bold">
                <tr>
                  <th scope="col" className="px-4 py-3.5">
                    نام کالا / خدمت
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
                  <th scope="col" className="px-4 py-3.5">
                    سفارش سریع
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10 text-xs sm:text-sm">
                {activePriceRows.map((item) => (
                  <tr key={item.id} className="hover:bg-ivory/70 transition-colors">
                    <th scope="row" className="px-4 py-3 font-bold text-forest">
                      <Link
                        to={`/items/${item.slug}`}
                        className="hover:text-gold-dark transition-colors"
                      >
                        {item.title}
                      </Link>
                    </th>
                    <td data-col="cat" className="px-3 py-3">
                      <span className="inline-block px-2 py-0.5 text-[11px] font-semibold rounded-sm bg-forest/8 text-forest">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                    </td>
                    <td data-col="unit" className="px-3 py-3 text-charcoal">
                      {item.unitLabel}
                    </td>
                    <td
                      data-col="price"
                      className="px-3 py-3 font-extrabold text-forest whitespace-nowrap tabular-nums"
                    >
                      {formatToman(item.priceToman)}
                    </td>
                    <td data-col="action" className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => addToCart(item, 1, false)}
                        className="px-3 py-1.5 bg-gold/12 hover:bg-gold text-gold-dark hover:text-ivory-light text-xs font-bold rounded-sm transition-colors cursor-pointer"
                      >
                        + افزودن به سبد
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Featured Services */}
      <section className="py-16 sm:py-20 bg-ivory-light border-y border-forest/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-gold-dark">
                تیم اجرایی مستقر در محدوده شهرک
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-forest">
                خدمات تخصصی در محل باغ‌ویلا
              </h2>
              <p className="text-sm text-charcoal-muted">
                سرویس استخر، باغبانی، نظافت پیش از ورود و تشریفات باربیکیو با تعرفه شفاف
              </p>
            </div>
            <Link
              to="/services"
              className="text-sm font-bold text-forest hover:text-gold-dark transition-colors shrink-0"
            >
              مشاهده همه خدمات ←
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((item) => (
              <CatalogCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* Why Zigurat Shop */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold text-gold-dark">{whyUs.kicker}</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-forest">
              {whyUs.title}
            </h2>
            <p className="text-sm sm:text-base leading-7 text-charcoal-muted">
              {whyUs.subtitle}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyUs.items.map((entry) => (
              <SpotlightCard
                key={entry.id}
                theme="light"
                spotlightColor="#C95218"
                intensity={0.14}
                borderGlow={0.35}
                className="!rounded-md !p-5 sm:!p-6 border border-forest/12 space-y-3"
              >
                <span className="w-11 h-11 rounded-md bg-forest/8 flex items-center justify-center">
                  <WhyUsIcon icon={entry.icon} />
                </span>
                <h3 className="text-base font-bold text-forest">{entry.title}</h3>
                <p className="text-xs sm:text-sm leading-6 text-charcoal-muted">
                  {entry.description}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <VisionManifestoSection />

      <ZafaraniehCoverageSection />
    </div>
  )
}
