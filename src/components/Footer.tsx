import { Link } from 'react-router-dom'
import { Clock, MapPin, MessageCircle, PhoneCall } from 'lucide-react'
import { useSiteConfig } from '../context/SiteConfigContext'
import { trackEvent } from '../services/analytics'
import { BrandLogo } from './BrandLogo'

interface FooterProps {
  onOpenConcierge: () => void
}

export function Footer({ onOpenConcierge }: FooterProps) {
  const { brand, contact } = useSiteConfig()

  return (
    <footer className="bg-forest-dark text-ivory border-t border-gold/20 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5 space-y-4">
          <BrandLogo variant="footer" />
          <p className="text-sm leading-7 text-ivory/80 max-w-md">
            {brand.shortDescriptionFa}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('global', 'whatsapp_click')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-gold text-ivory-light hover:bg-gold-dark rounded-sm transition-colors min-h-11"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              سفارش سریع در واتساپ
            </a>
            <button
              type="button"
              onClick={onOpenConcierge}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-ivory/25 text-ivory hover:bg-ivory/10 rounded-sm transition-colors cursor-pointer min-h-11"
            >
              هماهنگی پیش از ورود به ویلا
            </button>
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h2 className="text-sm font-bold text-gold">بخش‌های فروشگاه</h2>
          <ul className="space-y-2.5 text-sm text-ivory/80">
            <li>
              <Link to="/supermarket" className="hover:text-ivory transition-colors">
                سوپرمارکت
              </Link>
            </li>
            <li>
              <Link to="/home-appliances" className="hover:text-ivory transition-colors">
                لوازم خانگی
              </Link>
            </li>
            <li>
              <Link to="/cafe-restaurant" className="hover:text-ivory transition-colors">
                کافه و رستوران
              </Link>
            </li>
            <li>
              <Link to="/bbq-villa" className="hover:text-ivory transition-colors">
                باربیکیو و ویلا
              </Link>
            </li>
            <li>
              <Link to="/services" className="hover:text-ivory transition-colors">
                خدمات در محل ویلا
              </Link>
            </li>
            <li>
              <Link to="/price-list" className="hover:text-ivory transition-colors">
                لیست قیمت روز کالاها
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-ivory transition-colors">
                پنل مدیریت فروشگاه
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <h2 className="text-sm font-bold text-gold">ارتباط و پشتیبانی زعفرانیه</h2>
          <ul className="space-y-3 text-sm text-ivory/80">
            <li className="flex items-start gap-2.5">
              <PhoneCall className="size-4 text-gold shrink-0 mt-1" aria-hidden="true" />
              <a
                href={contact.phoneHref}
                onClick={() => trackEvent('global', 'phone_click')}
                dir="ltr"
                className="hover:text-ivory transition-colors"
              >
                {contact.phoneDisplay}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="size-4 text-gold shrink-0 mt-1" aria-hidden="true" />
              <span>{contact.addressFa}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="size-4 text-gold shrink-0 mt-1" aria-hidden="true" />
              <span>{contact.hoursFa}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 sm:pl-20 lg:pl-20 2xl:pl-8 pt-5 pb-20 sm:pb-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-right text-xs text-ivory/65">
          <p>{brand.copyrightFa}</p>
          <p dir="ltr" className="tracking-wider">
            {brand.domain}
          </p>
        </div>
      </div>
    </footer>
  )
}
