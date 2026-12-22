import { FormEvent, useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useSiteConfig } from '../context/SiteConfigContext'
import { submitOrderApi } from '../services/api'
import { trackEvent } from '../services/analytics'
import {
  OrderRecord,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
} from '../types/order'
import {
  formatToman,
  normalizeDigitsToEnglish,
  toPersianDigits,
} from '../utils/format'

export function CartDrawer() {
  const {
    entries,
    drawerOpen,
    totalCount,
    totalToman,
    closeDrawer,
    updateQuantity,
    removeFromCart,
    clearCart,
    toOrderItems,
    saveLocalOrderFallback,
  } = useCart()
  const { siteId, coverage, contact } = useSiteConfig()

  const dialogRef = useRef<HTMLDialogElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [zafaraniehZone, setZafaraniehZone] = useState(coverage.zones[0] || '')
  const [villaAddress, setVillaAddress] = useState('')
  const [preferredDateLabel, setPreferredDateLabel] = useState('امروز / نزدیک‌ترین زمان')
  const [preferredSlot, setPreferredSlot] = useState(
    coverage.deliverySlots[0] || '',
  )
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('pos_on_delivery')
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (drawerOpen && !dialog.open) {
      dialog.showModal()
    } else if (!drawerOpen && dialog.open) {
      dialog.close()
    }
  }, [drawerOpen])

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

  const buildWhatsappOrderLink = (order: OrderRecord) => {
    const lines = [
      `سفارش جدید زیگورات شاپ — کد پیگیری: ${order.orderCode}`,
      `نام: ${order.customerName}`,
      `تلفن: ${order.customerPhone}`,
      `محدوده: ${order.zafaraniehZone}`,
      `آدرس ویلا: ${order.villaAddress}`,
      `زمان: ${order.preferredDateLabel} | ${order.preferredSlot}`,
      `تسویه: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
      '--- اقلام / خدمات ---',
      ...order.items.map(
        (it) =>
          `• ${it.title} × ${it.quantity} (${formatToman(it.unitPriceToman * it.quantity)})`,
      ),
      `جمع کل: ${formatToman(order.totalToman)}`,
      order.notes ? `توضیحات: ${order.notes}` : '',
    ].filter(Boolean)

    return `${contact.whatsappHref}?text=${encodeURIComponent(lines.join('\n'))}`
  }

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    const form = formRef.current
    if (form && !form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLElement>(':invalid')
      firstInvalid?.focus()
      form.reportValidity()
      return
    }

    if (entries.length === 0) return

    const normalizedPhone = normalizeDigitsToEnglish(customerPhone.trim())
    setSubmitting(true)

    const payload = {
      customerName: customerName.trim(),
      customerPhone: normalizedPhone,
      zafaraniehZone,
      villaAddress: villaAddress.trim(),
      preferredDateLabel: preferredDateLabel.trim(),
      preferredSlot,
      paymentMethod,
      notes: notes.trim(),
      items: toOrderItems(),
      totalToman,
    }

    const res = await submitOrderApi(siteId, payload)
    setSubmitting(false)

    if (res.ok && res.order) {
      setConfirmedOrder(res.order)
      clearCart()
      return
    }

    if (res.available && !res.ok) {
      setSubmitError(res.error || 'خطا در ثبت سفارش. لطفاً مجدداً تلاش کنید.')
      return
    }

    // Local/demo fallback when running without PHP backend
    const now = new Date().toISOString()
    const fallbackOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderCode: `ZG-${String(Date.now()).slice(-5)}`,
      ...payload,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    }
    saveLocalOrderFallback(fallbackOrder)
    setConfirmedOrder(fallbackOrder)
    clearCart()
  }

  const handleCloseAndResetReceipt = () => {
    setConfirmedOrder(null)
    closeDrawer()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      closedby="any"
      onClose={closeDrawer}
      className="cart-drawer-dialog text-charcoal shadow-2xl border-e border-forest/15"
    >
      <div className="h-full flex flex-col bg-ivory-light">
        <header className="px-5 py-4 bg-ivory border-b border-forest/12 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="size-5 text-forest" aria-hidden="true" />
            <h1 id="cart-drawer-title" className="text-base font-extrabold text-forest">
              سبد سفارش و رزرو ویلا ({toPersianDigits(totalCount)})
            </h1>
          </div>
          <button
            type="button"
            onClick={handleCloseAndResetReceipt}
            autoFocus
            aria-label="بستن سبد سفارش"
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-sm border border-forest/15 text-forest hover:bg-forest hover:text-ivory-light transition-colors cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {confirmedOrder ? (
            <div className="p-5 bg-ivory border border-forest/20 rounded-sm space-y-4">
              <div className="flex items-center gap-3 text-forest">
                <CheckCircle2 className="size-7 text-[#1B7A43] shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-extrabold">
                    سفارش شما با موفقیت ثبت شد
                  </h2>
                  <p className="text-xs text-charcoal-muted">
                    کد پیگیری: <span className="font-mono font-bold text-forest">{confirmedOrder.orderCode}</span>
                  </p>
                </div>
              </div>

              <p className="text-sm leading-7 text-charcoal-muted">
                همکاران ما در زعفرانیه به‌زودی برای تایید نهایی و هماهنگی تحویل یا اعزام تیم با شماره{' '}
                <span dir="ltr" className="font-semibold text-forest">
                  {confirmedOrder.customerPhone}
                </span>{' '}
                تماس می‌گیرند.
              </p>

              <div className="p-3 bg-ivory-light border border-forest/10 rounded-sm text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">محدوده:</span>
                  <span className="font-semibold text-forest">{confirmedOrder.zafaraniehZone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">جمع کل:</span>
                  <span className="font-bold text-forest tabular-nums whitespace-nowrap shrink-0">{formatToman(confirmedOrder.totalToman)}</span>
                </div>
              </div>

              <a
                href={buildWhatsappOrderLink(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('global', 'whatsapp_click')}
                className="w-full min-h-11 px-4 inline-flex items-center justify-center gap-2 bg-[#25D366] text-white font-bold text-sm rounded-sm hover:opacity-95 transition-opacity"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                ارسال فاکتور سفارش در واتساپ
              </a>

              <button
                type="button"
                onClick={handleCloseAndResetReceipt}
                className="w-full min-h-11 px-4 border border-forest/25 text-forest text-sm font-semibold rounded-sm hover:bg-ivory-light cursor-pointer"
              >
                بازگشت به فروشگاه
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag
                className="size-10 text-forest/30 mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-bold text-forest">
                سبد خرید و رزرو شما در حال حاضر خالی است.
              </p>
              <p className="text-xs text-charcoal-muted max-w-xs mx-auto leading-6">
                کالاهای مورد نیاز یا خدمات نگهداری باغ‌ویلا را اضافه کنید تا ارسال یا زمان اعزام را ثبت کنید.
              </p>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <ul className="space-y-3" aria-label="اقلام داخل سبد">
                {entries.map(({ item, quantity }) => (
                  <li
                    key={item.id}
                    className="p-3 bg-ivory border border-forest/12 rounded-sm flex gap-3 items-start"
                  >
                    <img
                      src={item.images[0] || '/images/hero-villa-lifestyle.webp'}
                      alt={item.title}
                      width={72}
                      height={54}
                      loading="lazy"
                      className="w-18 h-14 object-cover rounded-sm shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-xs sm:text-sm font-bold text-forest leading-snug">
                          {item.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`حذف ${item.title}`}
                          className="p-1 text-charcoal-muted hover:text-[#B42318] cursor-pointer"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-gold-dark tabular-nums whitespace-nowrap shrink-0">
                          {formatToman(item.priceToman * quantity)}
                        </span>
                        <div className="inline-flex items-center border border-forest/20 rounded-sm bg-ivory-light">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, quantity + 1)}
                            aria-label={`افزایش تعداد ${item.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-forest cursor-pointer"
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold">
                            {toPersianDigits(quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, quantity - 1)}
                            aria-label={`کاهش تعداد ${item.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-forest cursor-pointer"
                          >
                            <Minus className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="p-3.5 bg-forest text-ivory-light rounded-sm flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium whitespace-nowrap">جمع قابل پرداخت در محل:</span>
                <span className="text-sm sm:text-base font-extrabold tabular-nums whitespace-nowrap shrink-0">
                  {formatToman(totalToman)}
                </span>
              </div>

              {/* Checkout Form */}
              <form
                ref={formRef}
                onSubmit={handleCheckoutSubmit}
                className="space-y-4 pt-2 border-t border-forest/15"
              >
                <h2 className="text-sm font-extrabold text-forest">
                  مشخصات تحویل و زمان‌بندی در زعفرانیه
                </h2>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-forest mb-1"
                  >
                    نام و نام خانوادگی <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    name="customerName"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    data-error="checkout-name-err"
                    className="w-full min-h-12 px-3 bg-ivory border border-forest/20 rounded-sm text-sm"
                  />
                  <div id="checkout-name-err" className="field-error-msg">
                    لطفاً نام خود را وارد کنید.
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-semibold text-forest"
                  >
                    شماره موبایل برای هماهنگی <span aria-hidden="true">*</span>
                  </label>
                  <span
                    id="checkout-phone-hint"
                    className="block text-[11px] text-charcoal-muted mb-1"
                  >
                    مثال: ۰۹۱۲۳۴۵۶۷۸۹ (۱۱ رقم)
                  </span>
                  <input
                    id="checkout-phone"
                    name="customerPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    dir="ltr"
                    pattern="^(?:0|\+?98|۰)?[9۹][0-9۰-۹]{9}$"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    aria-describedby="checkout-phone-hint"
                    data-error="checkout-phone-err"
                    className="w-full min-h-12 px-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
                  />
                  <div id="checkout-phone-err" className="field-error-msg">
                    شماره موبایل معتبر ۱۱ رقمی وارد کنید.
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-zone"
                    className="block text-xs font-semibold text-forest mb-1"
                  >
                    محدوده فعالیت (منطقه باغ‌ویلا)
                  </label>
                  <div className="relative">
                    <select
                      id="checkout-zone"
                      name="zafaraniehZone"
                      value={zafaraniehZone}
                      onChange={(e) => setZafaraniehZone(e.target.value)}
                      className="zigurat-select w-full h-12 pr-3 pl-9 bg-ivory border border-forest/20 rounded-md text-sm text-forest cursor-pointer"
                    >
                      {coverage.zones.map((zone) => (
                        <option key={zone} value={zone}>
                          {zone}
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
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold text-forest"
                  >
                    نام خیابان، کوچه، پلاک یا شماره قطعه ویلا <span aria-hidden="true">*</span>
                  </label>
                  <span
                    id="checkout-address-hint"
                    className="block text-[11px] text-charcoal-muted mb-1"
                  >
                    برای تحویل دقیق‌تر، نام باغ‌ویلا یا پلاک را بنویسید.
                  </span>
                  <textarea
                    id="checkout-address"
                    name="villaAddress"
                    required
                    minLength={4}
                    rows={2}
                    autoComplete="street-address"
                    value={villaAddress}
                    onChange={(e) => setVillaAddress(e.target.value)}
                    aria-describedby="checkout-address-hint"
                    data-error="checkout-address-err"
                    className="w-full p-3 bg-ivory border border-forest/20 rounded-sm text-sm"
                  />
                  <div id="checkout-address-err" className="field-error-msg">
                    لطفاً آدرس دقیق داخل شهرک را وارد کنید.
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="checkout-date"
                      className="block text-xs font-semibold text-forest mb-1"
                    >
                      روز مورد نظر
                    </label>
                    <input
                      id="checkout-date"
                      name="preferredDateLabel"
                      type="text"
                      value={preferredDateLabel}
                      onChange={(e) => setPreferredDateLabel(e.target.value)}
                      className="block w-full h-12 px-3 bg-ivory border border-forest/20 rounded-md text-sm"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <label
                      htmlFor="checkout-slot"
                      className="block text-xs font-semibold text-forest mb-1"
                    >
                      بازه زمانی
                    </label>
                    <div className="relative">
                      <select
                        id="checkout-slot"
                        name="preferredSlot"
                        value={preferredSlot}
                        onChange={(e) => setPreferredSlot(e.target.value)}
                        className="zigurat-select w-full h-12 pr-3 pl-8 bg-ivory border border-forest/20 rounded-md text-sm text-forest cursor-pointer"
                      >
                        {coverage.deliverySlots.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="size-4 text-charcoal-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </div>

                <fieldset className="space-y-2 p-3 bg-ivory border border-forest/15 rounded-sm">
                  <legend className="px-1 text-xs font-bold text-forest">
                    روش تسویه سفارش
                  </legend>
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map(
                    (method) => (
                      <label
                        key={method}
                        className="flex items-center gap-2.5 text-xs sm:text-sm text-charcoal cursor-pointer py-1"
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method}
                          checked={paymentMethod === method}
                          onChange={() => setPaymentMethod(method)}
                          className="accent-forest size-4 shrink-0"
                        />
                        <span>{PAYMENT_METHOD_LABELS[method]}</span>
                      </label>
                    ),
                  )}
                </fieldset>

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs font-semibold text-forest mb-1"
                  >
                    توضیحات تکمیلی (اختیاری)
                  </label>
                  <textarea
                    id="checkout-notes"
                    name="notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثلاً تحویل به سرایدار، کلید نزد نگهبانی، یا نیاز خاص..."
                    className="w-full p-3 bg-ivory border border-forest/20 rounded-sm text-sm"
                  />
                </div>

                {submitError && (
                  <div
                    role="status"
                    className="p-3 rounded-sm bg-[#FCE8E6] text-[#B42318] text-xs font-medium"
                  >
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-12 px-5 py-3 bg-forest hover:bg-forest-dark text-ivory-light font-bold text-sm rounded-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'در حال ثبت سفارش...'
                    : `ثبت نهایی سفارش (${formatToman(totalToman)})`}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
