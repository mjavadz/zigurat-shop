import { MessageCircle, PhoneCall } from 'lucide-react'
import { useSiteConfig } from '../context/SiteConfigContext'
import { trackEvent } from '../services/analytics'

export function FloatingSocialDock() {
  const { contact } = useSiteConfig()

  return (
    <div
      className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-30 flex flex-row sm:flex-col gap-2"
      aria-label="ارتباط سریع"
    >
      <a
        href={contact.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('global', 'whatsapp_click')}
        aria-label="ارتباط و سفارش در واتساپ"
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#25D366] text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
      >
        <MessageCircle className="size-4.5 sm:size-5" aria-hidden="true" />
      </a>
      <a
        href={contact.phoneHref}
        onClick={() => trackEvent('global', 'phone_click')}
        aria-label="تماس تلفنی با زیگورات شاپ"
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-forest text-ivory-light shadow-lg border border-gold/40 flex items-center justify-center hover:scale-105 transition-transform"
      >
        <PhoneCall className="size-4.5 sm:size-5" aria-hidden="true" />
      </a>
    </div>
  )
}
