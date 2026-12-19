export interface SiteConfig {
  siteId: string
  brand: {
    nameFa: string
    nameEn: string
    domain: string
    taglineFa: string
    shortDescriptionFa: string
    copyrightFa: string
  }
  hero: {
    locationIndicator: string
    headline: string
    supportingText: string
    primaryCtaText: string
    secondaryCtaText: string
    imageUrl: string
  }
  whyUs: {
    kicker: string
    title: string
    subtitle: string
    items: Array<{
      id: string
      icon: 'zap' | 'shield' | 'sparkles' | 'map'
      title: string
      description: string
    }>
  }
  vision: {
    kicker: string
    title: string
    leadQuote: string
    paragraphs: string[]
    slogans: string[]
    symbols: Array<{
      id: string
      icon: 'ziggurat' | 'decentralized' | 'resilience' | 'engineering'
      title: string
      caption: string
    }>
    endorsements: Array<{
      id: string
      unit: string
      title: string
      statement: string
      sealCode: string
    }>
  }
  coverage: {
    kicker: string
    title: string
    description: string
    zones: string[]
    deliverySlots: string[]
  }
  contact: {
    phoneDisplay: string
    phoneHref: string
    whatsappNumber: string
    whatsappHref: string
    instagramHandle: string
    instagramHref: string
    telegramHref: string
    addressFa: string
    hoursFa: string
  }
}
