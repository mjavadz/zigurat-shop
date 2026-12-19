import { useEffect, useState } from 'react'
import { BarChart3, Eye, MessageCircle, PhoneCall, ShoppingBag } from 'lucide-react'
import { useSiteConfig } from '../context/SiteConfigContext'
import { fetchAnalyticsSummaryApi } from '../services/api'
import { AnalyticsSummary } from '../types/analytics'
import { CatalogItem } from '../types/catalog'
import { toPersianDigits } from '../utils/format'

interface AdminAnalyticsPanelProps {
  items: CatalogItem[]
  serverConnected: boolean
}

export function AdminAnalyticsPanel({
  items,
  serverConnected,
}: AdminAnalyticsPanelProps) {
  const { siteId } = useSiteConfig()
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null)

  useEffect(() => {
    if (!serverConnected) return
    void fetchAnalyticsSummaryApi(siteId).then((res) => {
      if (res.ok && res.summary) {
        setSummary(res.summary)
      }
    })
  }, [serverConnected, siteId])

  if (!serverConnected) {
    return (
      <div className="p-8 bg-ivory-light border border-forest/12 rounded-sm text-sm text-charcoal-muted">
        آمار دقیق بازدیدها و کلیک‌ها پس از اتصال به دیتابیس MySQL در هاست سی‌پنل ثبت و نمایش داده می‌شود.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-5 bg-ivory-light border border-forest/12 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-charcoal-muted">
            <span>بازدید صفحات اقلام</span>
            <Eye className="size-4 text-gold-dark" aria-hidden="true" />
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {toPersianDigits(summary?.totalViews ?? 0)}
          </div>
        </div>

        <div className="p-5 bg-ivory-light border border-forest/12 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-charcoal-muted">
            <span>افزودن به سبد خرید</span>
            <ShoppingBag className="size-4 text-gold-dark" aria-hidden="true" />
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {toPersianDigits(summary?.totalCartAdds ?? 0)}
          </div>
        </div>

        <div className="p-5 bg-ivory-light border border-forest/12 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-charcoal-muted">
            <span>کلیک روی واتساپ</span>
            <MessageCircle className="size-4 text-[#25D366]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {toPersianDigits(summary?.totalWhatsappClicks ?? 0)}
          </div>
        </div>

        <div className="p-5 bg-ivory-light border border-forest/12 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-charcoal-muted">
            <span>کلیک روی تماس</span>
            <PhoneCall className="size-4 text-forest" aria-hidden="true" />
          </div>
          <div className="text-2xl font-extrabold text-forest">
            {toPersianDigits(summary?.totalPhoneClicks ?? 0)}
          </div>
        </div>
      </div>

      {summary && summary.topItems.length > 0 && (
        <div className="p-5 bg-ivory-light border border-forest/12 rounded-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-forest">
            <BarChart3 className="size-4 text-gold-dark" aria-hidden="true" />
            <span>پربازدیدترین کالاها و خدمات</span>
          </div>
          <ul className="space-y-2 text-xs">
            {summary.topItems.map((entry) => {
              const matched = items.find((i) => i.id === entry.targetId)
              return (
                <li
                  key={entry.targetId}
                  className="flex items-center justify-between p-2.5 bg-ivory rounded-sm"
                >
                  <span className="font-medium text-forest">
                    {matched?.title || entry.targetId}
                  </span>
                  <span className="font-bold text-gold-dark">
                    {toPersianDigits(entry.views)} بازدید
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
