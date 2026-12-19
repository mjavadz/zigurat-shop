import { CheckCircle2, Clock, MapPin } from 'lucide-react'
import { useSiteConfig } from '../context/SiteConfigContext'

export function ZafaraniehCoverageSection() {
  const { coverage } = useSiteConfig()

  return (
    <section
      id="zafaranieh-coverage"
      className="py-16 sm:py-20 bg-ivory border-y border-forest/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-bold tracking-wide text-gold-dark">
              {coverage.kicker}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-forest leading-tight">
              {coverage.title}
            </h2>
            <p className="text-sm sm:text-base leading-7 text-charcoal-muted">
              {coverage.description}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {coverage.zones.map((zone) => (
              <div
                key={zone}
                className="flex items-center gap-2.5 p-3 bg-ivory-light border border-forest/12 rounded-sm text-sm font-medium text-forest"
              >
                <MapPin className="size-4 text-gold-dark shrink-0" aria-hidden="true" />
                <span>{zone}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="p-6 sm:p-8 bg-ivory-light border border-forest/15 rounded-sm space-y-5">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-forest">
              <Clock className="size-5 text-gold-dark" aria-hidden="true" />
              <h2>بازه تحویل اقلام سوپرمارکتی و اعزام تیم خدمات</h2>
            </div>
            <p className="text-xs sm:text-sm text-charcoal-muted leading-7">
              پس از ثبت سفارش اقلام سوپرمارکتی یا خدمات ویلا، زمان تحویل متناسب با
              حضور شما یا سرایدار باغ‌ویلا هماهنگ می‌شود:
            </p>
            <ul className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm text-forest font-medium">
              {coverage.deliverySlots.map((slot) => (
                <li
                  key={slot}
                  className="flex items-center gap-2 p-3 bg-ivory border border-forest/12 rounded-sm"
                >
                  <CheckCircle2
                    className="size-4 text-gold-dark shrink-0"
                    aria-hidden="true"
                  />
                  <span>{slot}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
