import { Award, CheckCircle2, Quote } from 'lucide-react'
import { useSiteConfig } from '../context/SiteConfigContext'

function SymbolEmblem({
  icon,
}: {
  icon: 'ziggurat' | 'decentralized' | 'resilience' | 'engineering'
}) {
  switch (icon) {
    case 'ziggurat':
      return (
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
          <rect width="48" height="48" rx="6" fill="#0F4C3A" />
          <path d="M8 35H40V39H8V35Z" fill="#C95218" />
          <path d="M12 28H36V32.5H12V28Z" fill="#E3773D" />
          <path d="M16 21H32V25.5H16V21Z" fill="#FFFFFF" />
          <path d="M20.5 13H27.5V18.5H20.5V13Z" fill="#C95218" />
        </svg>
      )
    case 'decentralized':
      return (
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
          <rect width="48" height="48" rx="6" fill="#0F4C3A" />
          <circle cx="24" cy="24" r="5" fill="#C95218" />
          <circle cx="13" cy="14" r="3" fill="#FFFFFF" />
          <circle cx="35" cy="14" r="3" fill="#FFFFFF" />
          <circle cx="13" cy="34" r="3" fill="#FFFFFF" />
          <circle cx="35" cy="34" r="3" fill="#FFFFFF" />
          <path
            d="M15.5 16.5L20.5 21M32.5 16.5L27.5 21M15.5 31.5L20.5 27M32.5 31.5L27.5 27"
            stroke="#E3773D"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'resilience':
      return (
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
          <rect width="48" height="48" rx="6" fill="#0F4C3A" />
          <path
            d="M24 10L36 15V23.5C36 30.8 30.9 36.7 24 39C17.1 36.7 12 30.8 12 23.5V15L24 10Z"
            stroke="#FFFFFF"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M25.5 17L19.5 25H24L22.5 32L28.5 24H24L25.5 17Z"
            fill="#C95218"
          />
        </svg>
      )
    case 'engineering':
      return (
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
          <rect width="48" height="48" rx="6" fill="#0F4C3A" />
          <circle
            cx="24"
            cy="24"
            r="16"
            stroke="#E3773D"
            strokeWidth="1.6"
            strokeDasharray="3 2.5"
            fill="none"
          />
          <text
            x="24"
            y="29"
            textAnchor="middle"
            fontSize="14"
            fontWeight="800"
            letterSpacing="0.8"
            fontFamily="Estedad, system-ui, sans-serif"
            fill="#FFFFFF"
          >
            ZS
          </text>
        </svg>
      )
  }
}

export function VisionManifestoSection() {
  const { vision } = useSiteConfig()

  return (
    <section
      id="vision-manifesto"
      className="py-16 sm:py-20 bg-ivory-light border-t border-forest/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Narrative Manifesto & Lead Quote */}
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-bold tracking-wide text-gold-dark">
              {vision.kicker}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-forest leading-snug">
              {vision.title}
            </h2>
            <blockquote className="p-5 bg-forest text-ivory-light rounded-sm border-r-4 border-gold space-y-3">
              <Quote className="size-5 text-gold" aria-hidden="true" />
              <p className="text-sm sm:text-base font-semibold leading-7">
                {vision.leadQuote}
              </p>
            </blockquote>

            {/* Slogans */}
            <div className="space-y-2.5 pt-1">
              <h3 className="text-xs font-bold text-forest">
                شعارهای محوری زیگورات شاپ:
              </h3>
              <ul className="space-y-2">
                {vision.slogans.map((slogan) => (
                  <li
                    key={slogan}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 bg-ivory border border-forest/12 rounded-sm text-xs sm:text-sm font-semibold text-forest"
                  >
                    <CheckCircle2
                      className="size-4 text-gold-dark shrink-0"
                      aria-hidden="true"
                    />
                    <span>{slogan}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="p-5 sm:p-8 bg-ivory border border-forest/12 rounded-md space-y-4">
              {vision.paragraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-sm sm:text-base leading-8 text-charcoal text-right"
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Identity Symbols */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-forest">
                نمادها و ارکان هویتی سامانه زیگورات
              </h3>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {vision.symbols.map((sym) => (
                  <div
                    key={sym.id}
                    className="h-full p-4 bg-ivory border border-forest/12 rounded-md flex items-start gap-3.5"
                  >
                    <span className="shrink-0">
                      <SymbolEmblem icon={sym.icon} />
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-forest">
                        {sym.title}
                      </h4>
                      <p className="text-xs leading-6 text-charcoal-muted">
                        {sym.caption}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Management & Engineering Endorsements */}
        <div className="space-y-4 pt-4 border-t border-forest/12">
          <div className="flex items-center gap-2 text-sm font-bold text-forest">
            <Award className="size-5 text-gold-dark" aria-hidden="true" />
            <span>تاییدیه‌های مدیریت و تیم مهندسی زیگورات شاپ</span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {vision.endorsements.map((endorsement) => (
              <article
                key={endorsement.id}
                className="h-full p-6 bg-ivory border border-forest/15 rounded-md flex flex-col justify-between gap-4 relative overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gold-dark">
                      {endorsement.unit}
                    </span>
                    <span
                      dir="ltr"
                      className="px-2.5 py-1 text-[11px] font-mono font-bold bg-forest text-ivory-light rounded-sm"
                    >
                      {endorsement.sealCode}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-forest">
                    {endorsement.title}
                  </h3>
                  <p className="text-xs sm:text-sm leading-7 text-charcoal-muted">
                    {endorsement.statement}
                  </p>
                </div>

                <div className="pt-3 border-t border-forest/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-forest/80 font-semibold">
                  <span>تاییدشده برای اجرا در شهرک زعفرانیه کرج</span>
                  <span className="inline-flex items-center gap-1 text-gold-dark">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    معتبر — ۱۴۰۵
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
