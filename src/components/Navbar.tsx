import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronDown,
  Coffee,
  Flame,
  LayoutGrid,
  Menu,
  PhoneCall,
  ShoppingBag,
  ShoppingBasket,
  Tv,
  Wrench,
  X,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useSiteConfig } from '../context/SiteConfigContext'
import { trackEvent } from '../services/analytics'
import { DEPARTMENTS, DepartmentId } from '../types/catalog'
import { toPersianDigits } from '../utils/format'
import { BrandLogo } from './BrandLogo'

function DepartmentIcon({
  id,
  className = 'size-5',
}: {
  id: DepartmentId
  className?: string
}) {
  switch (id) {
    case 'supermarket':
      return <ShoppingBasket className={className} aria-hidden="true" />
    case 'home-appliances':
      return <Tv className={className} aria-hidden="true" />
    case 'cafe-restaurant':
      return <Coffee className={className} aria-hidden="true" />
    case 'bbq-villa':
      return <Flame className={className} aria-hidden="true" />
    case 'services':
      return <Wrench className={className} aria-hidden="true" />
  }
}

export function Navbar() {
  const { contact } = useSiteConfig()
  const { items } = useCatalog()
  const { totalCount, openDrawer } = useCart()
  const { pathname } = useLocation()

  const [megaMenuOpen, setMegaMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)

  const isDepartmentRoute = DEPARTMENTS.some((d) => d.path === pathname)

  // Close menus on route change
  useEffect(() => {
    setMegaMenuOpen(false)
    setMobileMenuOpen(false)
  }, [pathname])

  // Close mega-menu on outside click or Escape
  useEffect(() => {
    if (!megaMenuOpen) return
    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaMenuOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaMenuOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [megaMenuOpen])

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 text-sm font-medium transition-colors rounded-md whitespace-nowrap ${
      isActive
        ? 'text-forest bg-forest/8 font-bold'
        : 'text-charcoal-muted hover:text-forest hover:bg-forest/5'
    }`

  const countForDept = (deptId: DepartmentId) => {
    const dept = DEPARTMENTS.find((d) => d.id === deptId)
    if (!dept) return 0
    return items.filter((item) => {
      if (!dept.categories.includes(item.category)) return false
      if (dept.kind && item.kind !== dept.kind) return false
      return true
    }).length
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-forest/12 bg-ivory-light/95 backdrop-blur-md shadow-xs"
    >
      {/* Slim Top Utility Strip */}
      <div className="bg-forest-dark text-ivory/90 text-[11px] sm:text-xs py-1.5 px-3 sm:px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-x-3 min-w-0">
            <span className="font-semibold text-ivory-light truncate">
              <span className="sm:hidden">هایپرمارکت بومی زعفرانیه کرج</span>
              <span className="hidden sm:inline">
                هایپرمارکت بومی و خدمات ویلایی شهرک زعفرانیه کرج
              </span>
            </span>
            <span className="hidden md:inline text-ivory/30">|</span>
            <span className="hidden md:inline whitespace-nowrap">
              ارسال فوری زیر ۶۰ دقیقه با کارت‌خوان سیار
            </span>
          </div>
          <a
            href={contact.phoneHref}
            onClick={() => trackEvent('global', 'phone_click')}
            className="inline-flex items-center gap-1.5 font-semibold text-ivory-light hover:text-ivory transition-colors whitespace-nowrap shrink-0"
          >
            <PhoneCall className="size-3.5 text-gold" aria-hidden="true" />
            <span dir="ltr">{contact.phoneDisplay}</span>
          </a>
        </div>
      </div>

      {/* Minimalist Single-Row Primary Header */}
      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="shrink-0 min-w-0" aria-label="صفحه اصلی زیگورات شاپ">
          <BrandLogo variant="header" />
        </Link>

        {/* Clean 4-Item Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2" aria-label="منوی اصلی">
          <button
            type="button"
            onClick={() => setMegaMenuOpen((prev) => !prev)}
            aria-expanded={megaMenuOpen}
            aria-controls="departments-mega-menu"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              megaMenuOpen || isDepartmentRoute
                ? 'bg-forest text-ivory-light'
                : 'bg-forest/8 text-forest hover:bg-forest/14'
            }`}
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            <span>دسته‌بندی کالاها</span>
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${
                megaMenuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <NavLink to="/price-list" className={navLinkClass}>
            لیست قیمت روز
          </NavLink>

          <NavLink to="/services" className={navLinkClass}>
            خدمات ویلا
          </NavLink>

          <a
            href="/#zafaranieh-coverage"
            className="hidden lg:inline-flex px-3 py-2 text-sm font-medium text-charcoal-muted hover:text-forest hover:bg-forest/5 transition-colors rounded-md whitespace-nowrap"
          >
            محدوده فعالیت
          </a>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`سبد خرید و رزرو (${toPersianDigits(totalCount)} مورد)`}
            className="relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-bold bg-forest text-ivory-light hover:bg-forest-dark rounded-md transition-colors cursor-pointer min-h-10 sm:min-h-11 whitespace-nowrap"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">سبد سفارش</span>
            <span className="min-w-5 h-5 sm:min-w-6 sm:h-6 px-1.5 rounded-full bg-gold text-ivory-light text-[11px] sm:text-xs font-bold inline-flex items-center justify-center tabular-nums">
              {toPersianDigits(totalCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منو'}
            className="md:hidden min-w-10 min-h-10 inline-flex items-center justify-center border border-forest/15 hover:bg-forest/5 rounded-md text-forest cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Modern International Hypermarket Mega-Menu Panel */}
        {megaMenuOpen && (
          <div
            id="departments-mega-menu"
            role="region"
            aria-label="دپارتمان‌ها و دسته‌بندی‌های فروشگاه"
            className="hidden md:block absolute top-full right-4 left-4 lg:right-8 lg:left-8 mt-2 bg-ivory-light border border-forest/15 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="p-5 lg:p-6 grid grid-cols-2 lg:grid-cols-3 gap-3">
              {DEPARTMENTS.map((dept) => {
                const count = countForDept(dept.id)
                const active = pathname === dept.path
                return (
                  <Link
                    key={dept.id}
                    to={dept.path}
                    onClick={() => setMegaMenuOpen(false)}
                    className={`group p-4 rounded-lg border transition-colors duration-150 flex items-start gap-3.5 ${
                      active
                        ? 'bg-forest/6 border-gold'
                        : 'bg-ivory/60 border-forest/10 hover:bg-ivory-light hover:border-gold/70'
                    }`}
                  >
                    <span
                      className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? 'bg-forest text-ivory-light'
                          : 'bg-forest/10 text-forest group-hover:bg-forest group-hover:text-ivory-light'
                      }`}
                    >
                      <DepartmentIcon id={dept.id} className="size-5" />
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-forest group-hover:text-gold-dark transition-colors">
                          {dept.label}
                        </span>
                        <span className="text-[11px] font-bold text-charcoal-muted bg-ivory-light border border-forest/12 px-2 py-0.5 rounded-full tabular-nums shrink-0">
                          {toPersianDigits(count)} مورد
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-muted leading-5 line-clamp-2">
                        {dept.kicker}
                      </p>
                    </div>
                  </Link>
                )
              })}

              {/* Featured All-Catalog Card inside the 3x2 Mega-Menu Grid */}
              <Link
                to="/catalog"
                onClick={() => setMegaMenuOpen(false)}
                className="group p-4 rounded-lg bg-forest text-ivory-light hover:bg-forest-dark transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">همه کالاها و خدمات</span>
                  <ArrowLeft className="size-4 text-gold transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                </div>
                <p className="text-xs text-ivory/80 leading-5">
                  جستجو، فیلتر پیشرفته و مقایسه قیمت میان {toPersianDigits(items.length)} کالا و سرویس فعال زیگورات شاپ
                </p>
              </Link>
            </div>

            <div className="bg-ivory/80 border-t border-forest/10 px-6 py-3 flex items-center justify-between gap-4 text-xs">
              <span className="text-charcoal-muted">
                پوشش ارسال فوری: غرب کرج، کردان، تهراندشت، سهیلیه و شهرک زعفرانیه
              </span>
              <Link
                to="/price-list"
                onClick={() => setMegaMenuOpen(false)}
                className="font-bold text-gold-dark hover:text-forest transition-colors inline-flex items-center gap-1 whitespace-nowrap"
              >
                مشاهده جدول کامل قیمت روز
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Dim Backdrop when Mega-Menu is Open */}
      {megaMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMegaMenuOpen(false)}
          className="hidden md:block fixed inset-0 top-[104px] bg-forest-dark/20 backdrop-blur-[1px] -z-10"
        />
      )}

      {/* Clean Modern Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav"
          aria-label="منوی موبایل"
          className="md:hidden border-t border-forest/10 bg-ivory-light px-4 py-4 space-y-4 shadow-xl"
        >
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-charcoal-muted px-1">
              دسته‌بندی‌های فروشگاه
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEPARTMENTS.map((dept) => {
                const count = countForDept(dept.id)
                const active = pathname === dept.path
                return (
                  <NavLink
                    key={dept.id}
                    to={dept.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-3 rounded-lg border flex flex-col gap-2 transition-colors ${
                      active
                        ? 'bg-forest text-ivory-light border-forest'
                        : 'bg-ivory border-forest/12 text-forest'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <DepartmentIcon
                        id={dept.id}
                        className={`size-4 ${active ? 'text-gold' : 'text-gold-dark'}`}
                      />
                      <span
                        className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full ${
                          active ? 'bg-ivory-light/15 text-ivory' : 'bg-ivory-light text-charcoal-muted'
                        }`}
                      >
                        {toPersianDigits(count)}
                      </span>
                    </div>
                    <span className="text-xs font-bold leading-snug">{dept.label}</span>
                  </NavLink>
                )
              })}
              <Link
                to="/catalog"
                onClick={() => setMobileMenuOpen(false)}
                className="p-3 rounded-lg bg-forest text-ivory-light flex flex-col justify-between gap-2"
              >
                <ArrowLeft className="size-4 text-gold" aria-hidden="true" />
                <span className="text-xs font-bold leading-snug">همه کالاها و خدمات</span>
              </Link>
            </div>
          </div>

          <div className="pt-3 border-t border-forest/10 flex items-center justify-between gap-2">
            <Link
              to="/price-list"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 min-h-10 inline-flex items-center justify-center rounded-md bg-gold text-ivory-light text-xs font-bold"
            >
              لیست قیمت روز
            </Link>
            <a
              href="/#zafaranieh-coverage"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 min-h-10 inline-flex items-center justify-center rounded-md border border-forest/15 text-forest text-xs font-semibold"
            >
              محدوده فعالیت
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}
