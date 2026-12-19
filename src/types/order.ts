export type OrderStatus = 'new' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled'

export type PaymentMethod = 'pos_on_delivery' | 'cash_on_delivery' | 'whatsapp_confirm'

export interface OrderItemSnapshot {
  itemId: string
  sku: string
  title: string
  kind: 'product' | 'service'
  unitLabel: string
  unitPriceToman: number
  quantity: number
}

export interface OrderRecord {
  id: string
  orderCode: string
  customerName: string
  customerPhone: string
  zafaraniehZone: string
  villaAddress: string
  preferredDateLabel: string
  preferredSlot: string
  paymentMethod: PaymentMethod
  notes: string
  items: OrderItemSnapshot[]
  totalToman: number
  status: OrderStatus
  createdAt: string
  updatedAt: string
}

export interface OrderSubmitInput {
  customerName: string
  customerPhone: string
  zafaraniehZone: string
  villaAddress: string
  preferredDateLabel: string
  preferredSlot: string
  paymentMethod: PaymentMethod
  notes: string
  items: OrderItemSnapshot[]
  totalToman: number
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pos_on_delivery: 'پرداخت با کارت‌خوان سیار در محل ویلا',
  cash_on_delivery: 'پرداخت نقدی یا کارت‌به‌کارت در محل',
  whatsapp_confirm: 'ثبت سفارش و هماهنگی نهایی در واتساپ',
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'سفارش جدید',
  confirmed: 'تایید شده',
  in_progress: 'در حال ارسال / انجام',
  completed: 'تحویل / انجام شد',
  cancelled: 'لغو شده',
}
