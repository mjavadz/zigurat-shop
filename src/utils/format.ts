const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => persianDigits[Number(digit)] ?? digit)
}

export function normalizeDigitsToEnglish(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

export function formatToman(amount: number): string {
  const rounded = Math.max(0, Math.round(amount))
  const formatted = new Intl.NumberFormat('fa-IR').format(rounded)
  return `${formatted} تومان`
}

export function slugifyCatalogTitle(text: string): string {
  const cleaned = text
    .trim()
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return cleaned || `item-${Date.now()}`
}
