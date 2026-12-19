interface BrandLogoProps {
  variant?: 'header' | 'footer'
}

export function BrandLogo({ variant = 'header' }: BrandLogoProps) {
  const isFooter = variant === 'footer'

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3">
      <svg
        viewBox="0 0 48 48"
        width="40"
        height="40"
        aria-hidden="true"
        className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-lg shadow-xs"
      >
        {/* Emblem Badge */}
        <rect
          width="48"
          height="48"
          rx="11"
          fill={isFooter ? '#FFFFFF' : '#0F4C3A'}
        />
        {/* Shopping Bag / Supply Handle */}
        <path
          d="M19 15V12.4C19 9.7 21.24 7.5 24 7.5C26.76 7.5 29 9.7 29 12.4V15"
          stroke={isFooter ? '#0F4C3A' : '#E3773D'}
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
        {/* Stepped Ziggurat Tier 1 (Collar / Crown) */}
        <rect x="14.5" y="14.5" width="19" height="4.5" rx="1.4" fill="#C95218" />
        {/* Stepped Ziggurat Tier 2 (Goods Crate / Bag Body) */}
        <rect
          x="11"
          y="20.5"
          width="26"
          height="9.5"
          rx="1.8"
          fill={isFooter ? '#0F4C3A' : '#FFFFFF'}
        />
        {/* Verified Delivery / Service Checkmark */}
        <path
          d="M19.8 25.3L22.6 28L28.2 22.7"
          stroke={isFooter ? '#FFFFFF' : '#0F4C3A'}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Stepped Ziggurat Tier 3 (Grounded Foundation Base) */}
        <rect x="7.5" y="31.5" width="33" height="7.5" rx="2" fill="#C95218" />
      </svg>

      <span className="flex flex-col leading-tight min-w-0">
        <span
          className={`text-[15px] sm:text-lg font-extrabold tracking-tight truncate ${
            isFooter ? 'text-ivory-light' : 'text-forest'
          }`}
        >
          زیگورات شاپ
        </span>
        <span
          dir="ltr"
          className={`text-[9px] sm:text-[10px] font-bold tracking-[0.14em] uppercase ${
            isFooter ? 'text-ivory/85' : 'text-gold-dark'
          }`}
        >
          ZIGURAT HYPERSHOP
        </span>
      </span>
    </span>
  )
}
