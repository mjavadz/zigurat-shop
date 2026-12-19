import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useSiteConfig } from '../context/SiteConfigContext'
import { fetchOrdersApi, updateOrderStatusApi } from '../services/api'
import {
  ORDER_STATUS_LABELS,
  OrderRecord,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
} from '../types/order'
import { formatToman, toPersianDigits } from '../utils/format'

interface AdminOrdersPanelProps {
  serverConnected: boolean
}

export function AdminOrdersPanel({ serverConnected }: AdminOrdersPanelProps) {
  const { siteId } = useSiteConfig()
  const { getLocalOrdersFallback } = useCart()
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')

  const loadOrders = useCallback(async () => {
    setLoading(true)
    if (serverConnected) {
      const res = await fetchOrdersApi(siteId)
      if (res.ok && res.orders) {
        setOrders(res.orders)
        setLoading(false)
        return
      }
    }
    setOrders(getLocalOrdersFallback())
    setLoading(false)
  }, [getLocalOrdersFallback, serverConnected, siteId])

  useEffect(() => {
    void loadOrders()
  }, [loadOrders])

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    if (serverConnected) {
      const res = await updateOrderStatusApi(siteId, orderId, nextStatus)
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
        )
      }
      return
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
    )
  }

  const visibleOrders = orders.filter(
    (o) => statusFilter === 'all' || o.status === statusFilter,
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-sm border cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-forest text-ivory-light border-forest'
                : 'bg-ivory-light text-forest border-forest/15'
            }`}
          >
            همه ({toPersianDigits(orders.length)})
          </button>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm border cursor-pointer ${
                statusFilter === st
                  ? 'bg-forest text-ivory-light border-forest'
                  : 'bg-ivory-light text-forest border-forest/15'
              }`}
            >
              {ORDER_STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-forest/20 text-forest rounded-sm bg-ivory-light cursor-pointer"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          به‌روزرسانی لیست
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-charcoal-muted">
          در حال دریافت سفارش‌ها...
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="p-10 text-center bg-ivory-light border border-forest/12 rounded-sm text-sm text-charcoal-muted">
          هنوز سفارشی با این وضعیت ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => (
            <article
              key={order.id}
              className="p-5 bg-ivory-light border border-forest/15 rounded-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span dir="ltr" className="px-2.5 py-1 text-xs font-mono font-bold bg-forest text-ivory-light rounded-sm">
                    {order.orderCode}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-forest">
                    {order.customerName}
                  </h3>
                  <a
                    href={`tel:${order.customerPhone}`}
                    dir="ltr"
                    className="text-xs font-semibold text-gold-dark hover:underline"
                  >
                    {order.customerPhone}
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor={`st-${order.id}`} className="visually-hidden">
                    تغییر وضعیت سفارش
                  </label>
                  <select
                    id={`st-${order.id}`}
                    value={order.status}
                    onChange={(e) =>
                      void handleStatusChange(order.id, e.target.value as OrderStatus)
                    }
                    className="min-h-10 px-3 bg-ivory border border-forest/20 rounded-sm text-xs font-semibold text-forest"
                  >
                    {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-xs text-charcoal-muted">
                <div>
                  <strong className="text-forest">محدوده و آدرس:</strong>{' '}
                  {order.zafaraniehZone} — {order.villaAddress}
                </div>
                <div>
                  <strong className="text-forest">زمان و تسویه:</strong>{' '}
                  {order.preferredDateLabel} ({order.preferredSlot}) ·{' '}
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </div>
              </div>

              <div className="p-3 bg-ivory border border-forest/10 rounded-sm space-y-1.5">
                {order.items.map((item, idx) => (
                  <div
                    key={item.itemId + idx}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-forest">
                      {item.title} × {toPersianDigits(item.quantity)}
                    </span>
                    <span className="text-charcoal-muted">
                      {item.unitPriceToman > 0
                        ? formatToman(item.unitPriceToman * item.quantity)
                        : 'توافقی / کانسیرج'}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-forest/10 flex justify-between text-xs font-extrabold text-forest">
                  <span>جمع کل</span>
                  <span>
                    {order.totalToman > 0
                      ? formatToman(order.totalToman)
                      : 'نیاز به استعلام'}
                  </span>
                </div>
              </div>

              {order.notes && (
                <p className="text-xs text-charcoal-muted bg-ivory p-2.5 rounded-sm">
                  <strong className="text-forest">یادداشت مشتری:</strong> {order.notes}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
