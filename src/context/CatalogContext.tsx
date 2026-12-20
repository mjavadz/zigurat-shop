import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { INITIAL_CATALOG_ITEMS } from '../data/catalog'
import {
  createCatalogItemApi,
  deleteCatalogItemApi,
  fetchCatalogFromApi,
  seedCatalogApi,
  updateCatalogItemApi,
} from '../services/api'
import { CatalogItem, CatalogItemInput } from '../types/catalog'
import { slugifyCatalogTitle } from '../utils/format'
import { useSiteConfig } from './SiteConfigContext'

const LOCAL_STORAGE_KEY = 'zigurat_shop_catalog_v4'

interface CatalogContextValue {
  items: CatalogItem[]
  loading: boolean
  serverConnected: boolean
  usingDemoFallback: boolean
  refresh: () => Promise<void>
  addItem: (input: CatalogItemInput) => Promise<{ ok: boolean; item?: CatalogItem; error?: string }>
  updateItem: (
    id: string,
    patch: Partial<CatalogItemInput>,
  ) => Promise<{ ok: boolean; item?: CatalogItem; error?: string }>
  removeItem: (id: string) => Promise<{ ok: boolean; error?: string }>
  seedInitialCatalog: () => Promise<{ ok: boolean; inserted?: number; error?: string }>
  getItemBySlug: (slug: string) => CatalogItem | undefined
}

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined)

function readLocalCatalog(): CatalogItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return INITIAL_CATALOG_ITEMS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as CatalogItem[])
      : INITIAL_CATALOG_ITEMS
  } catch {
    return INITIAL_CATALOG_ITEMS
  }
}

function writeLocalCatalog(items: CatalogItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Ignore storage quota errors
  }
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { siteId } = useSiteConfig()
  const [items, setItems] = useState<CatalogItem[]>(() => readLocalCatalog())
  const [loading, setLoading] = useState(true)
  const [serverConnected, setServerConnected] = useState(false)
  const [usingDemoFallback, setUsingDemoFallback] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    const result = await fetchCatalogFromApi(siteId)
    if (result.available && result.dbReady && result.items) {
      setServerConnected(true)
      if (result.items.length > 0) {
        setItems(result.items)
        setUsingDemoFallback(false)
      } else {
        setItems(INITIAL_CATALOG_ITEMS)
        setUsingDemoFallback(true)
      }
    } else {
      setServerConnected(false)
      setItems(readLocalCatalog())
      setUsingDemoFallback(true)
    }
    setLoading(false)
  }, [siteId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const addItem = useCallback(
    async (input: CatalogItemInput) => {
      const normalizedSlug = input.slug.trim() || slugifyCatalogTitle(input.title)
      const payload: CatalogItemInput = {
        ...input,
        slug: normalizedSlug,
        isDemo: false,
      }

      if (serverConnected) {
        // Prevent the first custom product from replacing the 46 demo preview items on an empty DB
        if (usingDemoFallback) {
          await seedCatalogApi(siteId, INITIAL_CATALOG_ITEMS)
        }
        const res = await createCatalogItemApi(siteId, payload)
        if (res.ok && res.item) {
          await refresh()
          return { ok: true, item: res.item }
        }
        return { ok: false, error: res.error || 'خطا در ذخیره روی سرور.' }
      }

      const now = new Date().toISOString()
      const newItem: CatalogItem = {
        ...payload,
        id: `zg-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      }
      const next = [newItem, ...items]
      setItems(next)
      writeLocalCatalog(next)
      setUsingDemoFallback(false)
      return { ok: true, item: newItem }
    },
    [items, refresh, serverConnected, siteId, usingDemoFallback],
  )

  const updateItem = useCallback(
    async (id: string, patch: Partial<CatalogItemInput>) => {
      if (serverConnected) {
        const res = await updateCatalogItemApi(siteId, id, patch)
        if (res.ok && res.item) {
          await refresh()
          return { ok: true, item: res.item }
        }
        return { ok: false, error: res.error || 'خطا در به‌روزرسانی روی سرور.' }
      }

      const now = new Date().toISOString()
      let updated: CatalogItem | undefined
      const next = items.map((item) => {
        if (item.id !== id) return item
        updated = { ...item, ...patch, updatedAt: now }
        return updated
      })
      setItems(next)
      writeLocalCatalog(next)
      return updated
        ? { ok: true, item: updated }
        : { ok: false, error: 'آیتم مورد نظر یافت نشد.' }
    },
    [items, refresh, serverConnected, siteId, usingDemoFallback],
  )

  const removeItem = useCallback(
    async (id: string) => {
      if (serverConnected) {
        const res = await deleteCatalogItemApi(siteId, id)
        if (res.ok) {
          await refresh()
          return { ok: true }
        }
        return { ok: false, error: res.error || 'خطا در حذف از سرور.' }
      }

      const next = items.filter((item) => item.id !== id)
      setItems(next)
      writeLocalCatalog(next)
      return { ok: true }
    },
    [items, refresh, serverConnected, siteId, usingDemoFallback],
  )

  const seedInitialCatalog = useCallback(async () => {
    if (!serverConnected) {
      setItems(INITIAL_CATALOG_ITEMS)
      writeLocalCatalog(INITIAL_CATALOG_ITEMS)
      return { ok: true, inserted: INITIAL_CATALOG_ITEMS.length }
    }
    const res = await seedCatalogApi(siteId, INITIAL_CATALOG_ITEMS)
    if (res.ok) {
      await refresh()
    }
    return res
  }, [refresh, serverConnected, siteId])

  const getItemBySlug = useCallback(
    (slug: string) => items.find((item) => item.slug === slug),
    [items],
  )

  const value = useMemo(
    () => ({
      items,
      loading,
      serverConnected,
      usingDemoFallback,
      refresh,
      addItem,
      updateItem,
      removeItem,
      seedInitialCatalog,
      getItemBySlug,
    }),
    [
      items,
      loading,
      serverConnected,
      usingDemoFallback,
      refresh,
      addItem,
      updateItem,
      removeItem,
      seedInitialCatalog,
      getItemBySlug,
    ],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext)
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider')
  }
  return ctx
}
