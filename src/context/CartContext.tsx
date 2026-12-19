import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { trackEvent } from '../services/analytics'
import { CatalogItem } from '../types/catalog'
import { OrderItemSnapshot, OrderRecord } from '../types/order'
import type { ToastItem } from '../components/farsify/toast-stack'

const CART_STORAGE_KEY = 'zigurat_shop_cart_v1'
const ORDERS_STORAGE_KEY = 'zigurat_shop_local_orders_v1'

export interface CartEntry {
  item: CatalogItem
  quantity: number
}

interface CartContextValue {
  entries: CartEntry[]
  drawerOpen: boolean
  totalCount: number
  totalToman: number
  toasts: ToastItem[]
  openDrawer: () => void
  closeDrawer: () => void
  addToCart: (item: CatalogItem, qty?: number, openOnAdd?: boolean) => void
  updateQuantity: (itemId: string, quantity: number) => void
  removeFromCart: (itemId: string) => void
  clearCart: () => void
  dismissToasts: () => void
  toOrderItems: () => OrderItemSnapshot[]
  saveLocalOrderFallback: (order: OrderRecord) => void
  getLocalOrdersFallback: () => OrderRecord[]
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

function loadStoredCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CartEntry[]) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<CartEntry[]>(() => loadStoredCart())
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // Ignore storage error
    }
  }, [entries])

  useEffect(() => {
    if (toasts.length === 0) return
    const timer = window.setTimeout(() => {
      setToasts([])
    }, 3800)
    return () => window.clearTimeout(timer)
  }, [toasts])

  const openDrawer = useCallback(() => {
    setToasts([])
    setDrawerOpen(true)
  }, [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const dismissToasts = useCallback(() => setToasts([]), [])

  const addToCart = useCallback(
    (item: CatalogItem, qty = 1, openOnAdd = false) => {
      trackEvent(item.id, 'cart_add')
      setEntries((prev) => {
        const idx = prev.findIndex((entry) => entry.item.id === item.id)
        if (idx >= 0) {
          return prev.map((entry, i) =>
            i === idx ? { ...entry, item, quantity: entry.quantity + qty } : entry,
          )
        }
        return [...prev, { item, quantity: qty }]
      })
      if (openOnAdd) {
        setToasts([])
        setDrawerOpen(true)
      } else {
        setToasts([
          {
            id: `${item.id}-${Date.now()}`,
            type: 'success',
            title: 'به سبد اضافه شد',
            body: item.title,
            actionLabel: 'سبد',
          },
        ])
      }
    },
    [],
  )

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity <= 0) {
      setEntries((prev) => prev.filter((entry) => entry.item.id !== itemId))
      return
    }
    setEntries((prev) =>
      prev.map((entry) =>
        entry.item.id === itemId ? { ...entry, quantity } : entry,
      ),
    )
  }, [])

  const removeFromCart = useCallback((itemId: string) => {
    setEntries((prev) => prev.filter((entry) => entry.item.id !== itemId))
  }, [])

  const clearCart = useCallback(() => setEntries([]), [])

  const totalCount = useMemo(
    () => entries.reduce((sum, entry) => sum + entry.quantity, 0),
    [entries],
  )

  const totalToman = useMemo(
    () =>
      entries.reduce(
        (sum, entry) => sum + entry.item.priceToman * entry.quantity,
        0,
      ),
    [entries],
  )

  const toOrderItems = useCallback((): OrderItemSnapshot[] => {
    return entries.map((entry) => ({
      itemId: entry.item.id,
      sku: entry.item.sku,
      title: entry.item.title,
      kind: entry.item.kind,
      unitLabel: entry.item.unitLabel,
      unitPriceToman: entry.item.priceToman,
      quantity: entry.quantity,
    }))
  }, [entries])

  const saveLocalOrderFallback = useCallback((order: OrderRecord) => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY)
      const list = raw ? (JSON.parse(raw) as OrderRecord[]) : []
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify([order, ...list]))
    } catch {
      // Ignore storage error
    }
  }, [])

  const getLocalOrdersFallback = useCallback((): OrderRecord[] => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as OrderRecord[]) : []
    } catch {
      return []
    }
  }, [])

  const value = useMemo(
    () => ({
      entries,
      drawerOpen,
      totalCount,
      totalToman,
      toasts,
      openDrawer,
      closeDrawer,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      dismissToasts,
      toOrderItems,
      saveLocalOrderFallback,
      getLocalOrdersFallback,
    }),
    [
      entries,
      drawerOpen,
      totalCount,
      totalToman,
      toasts,
      openDrawer,
      closeDrawer,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      dismissToasts,
      toOrderItems,
      saveLocalOrderFallback,
      getLocalOrdersFallback,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider')
  }
  return ctx
}
