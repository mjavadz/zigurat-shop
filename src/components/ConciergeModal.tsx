import { FormEvent, useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronDown, MessageCircle, Sparkles, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useSiteConfig } from '../context/SiteConfigContext'
import { submitOrderApi } from '../services/api'
import { trackEvent } from '../services/analytics'
import { OrderRecord } from '../types/order'
import { normalizeDigitsToEnglish } from '../utils/format'

interface ConciergeModalProps {
  open: boolean
  onClose: () => void
}

export function ConciergeModal({ open, onClose }: ConciergeModalProps) {
  const { siteId, coverage, contact } = useSiteConfig()
  const { saveLocalOrderFallback } = useCart()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [zone, setZone] = useState(coverage.zones[0] || '')
  const [address, setAddress] = useState('')
  const [requestDetails, setRequestDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submittedCode, setSubmittedCode] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
    }

    let pressedOutside = false
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e)
    }
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close()
      }
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const form = formRef.current
    if (form && !form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLElement>(':invalid')
      firstInvalid?.focus()
      form.reportValidity()
      return
    }

    setSubmitting(true)
    const normalizedPhone = normalizeDigitsToEnglish(phone.trim())
    const payload = {
      customerName: name.trim(),
      customerPhone: normalizedPhone,
      zafaraniehZone: zone,
      villaAddress: address.trim() || 'هماهنگی تلفنی در زعفرانیه',
      preferredDateLabel: 'فوری / کانسیرج اختصاصی',
      preferredSlot: coverage.deliverySlots[0] || 'ارسال فوری',
      paymentMethod: 'whatsapp_confirm' as const,
      notes: requestDetails.trim(),
      items: [
        {
          itemId: 'concierge-custom',
          sku: 'ZG-CONCIERGE',
          title: 'درخواست کانسیرج و خرید اختصاصی ویلا',
          kind: 'service' as const,
          unitLabel: 'برآورد سفارشی',
          unitPriceToman: 0,
          quantity: 1,
        },
      ],
      totalToman: 0,
    }

    const res = await submitOrderApi(siteId, payload)
    setSubmitting(false)

    if (res.ok && res.order) {
      setSubmittedCode(res.order.orderCode)
      return
    }
    if (res.available && !res.ok) {
      setError(res.error || 'ثبت درخواست ناموفق بود.')
      return
    }

    const now = new Date().toISOString()
    const fallback: OrderRecord = {
      id: `conc-${Date.now()}`,
      orderCode: `ZC-${String(Date.now()).slice(-5)}`,
      ...payload,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    }
    saveLocalOrderFallback(fallback)
    setSubmittedCode(fallback.orderCode)
  }

  const handleClose = () => {
    setSubmittedCode(null)
    setError(null)
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="concierge-modal-title"
      closedby="any"
      onClose={handleClose}
      className="w-[min(94vw,32rem)] bg-ivory-light text-charcoal border border-forest/15 rounded-sm p-0 shadow-2xl"
    >
      <div className="p-6 space-y-5">
        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-sm bg-forest text-ivory-light flex items-center justify-center shrink-0">
              <Sparkles className="size-5 text-gold" aria-hidden="true" />
            </span>
            <div>
              <h1 id="concierge-modal-title" className="text-lg font-extrabold text-forest">
                درخواست فوری کانسیرج باغ‌ویلا
              </h1>
              <p className="text-xs text-charcoal-muted">
                اقلام سوپرمارکتی خاص، تعمیرات فوری یا آماده‌سازی سفارشی در زعفرانیه
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن پنجره"
            className="min-w-10 min-h-10 inline-flex items-center justify-center rounded-sm text-charcoal-muted hover:text-forest cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        {submittedCode ? (
          <div className="p-4 bg-ivory border border-forest/15 rounded-sm space-y-4">
            <div className="flex items-center gap-2.5 text-forest">
              <CheckCircle2 className="size-6 text-[#1B7A43]" aria-hidden="true" />
              <span className="font-bold text-sm">
                درخواست شما با کد {submittedCode} ثبت شد
              </span>
            </div>
            <p className="text-xs sm:text-sm text-charcoal-muted leading-6">
              اپراتور کانسیرج زیگورات شاپ در کمتر از ۱۵ دقیقه با شما تماس می‌گیرد.
            </p>
            <div className="flex gap-2">
              <a
                href={`${contact.whatsappHref}?text=${encodeURIComponent(`سلام، درخواست کانسیرج ${submittedCode}: ${requestDetails}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('global', 'whatsapp_click')}
                className="flex-1 min-h-11 px-4 inline-flex items-center justify-center gap-2 bg-[#25D366] text-white text-xs sm:text-sm font-bold rounded-sm"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                پیگیری در واتساپ
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 min-h-11 border border-forest/20 text-forest text-sm font-semibold rounded-sm cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        ) : (
          <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="concierge-name"
                  className="block text-xs font-semibold text-forest mb-1"
                >
                  نام شما <span aria-hidden="true">*</span>
                </label>
                <input
                  id="concierge-name"
                  type="text"
                  required
                  autoFocus
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="concierge-phone"
                  className="block text-xs font-semibold text-forest mb-1"
                >
                  شماره تماس <span aria-hidden="true">*</span>
                </label>
                <input
                  id="concierge-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  dir="ltr"
                  autoComplete="tel"
                  pattern="^(?:0|\+?98|۰)?[9۹][0-9۰-۹]{9}$"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912..."
                  className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="concierge-zone"
                  className="block text-xs font-semibold text-forest mb-1"
                >
                  محدوده باغ‌ویلا
                </label>
                <div className="relative">
                  <select
                    id="concierge-zone"
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="zigurat-select w-full h-11 pr-3 pl-9 bg-ivory border border-forest/20 rounded-md text-sm text-forest cursor-pointer"
                  >
                    {coverage.zones.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="size-4 text-charcoal-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="concierge-address"
                  className="block text-xs font-semibold text-forest mb-1"
                >
                  خیابان یا پلاک ویلا
                </label>
                <input
                  id="concierge-address"
                  type="text"
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="اختیاری"
                  className="w-full min-h-11 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="concierge-details"
                className="block text-xs font-semibold text-forest mb-1"
              >
                شرح نیاز یا اقلام سفارشی <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="concierge-details"
                required
                minLength={5}
                rows={3}
                value={requestDetails}
                onChange={(e) => setRequestDetails(e.target.value)}
                placeholder="مثلاً خرید اقلام سوپرمارکتی، گل‌آرایی میز، سرویس فوری پکیج موتورخانه..."
                className="w-full p-3 bg-ivory border border-forest/20 rounded-sm text-sm"
              />
            </div>

            {error && (
              <div role="status" className="text-xs text-[#B42318] font-medium">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-11 px-4 border border-forest/20 text-forest text-sm font-medium rounded-sm cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 px-6 bg-forest hover:bg-forest-dark text-ivory-light text-sm font-bold rounded-sm cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'در حال ارسال...' : 'ثبت درخواست کانسیرج'}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
