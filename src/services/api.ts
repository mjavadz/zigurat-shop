import { CatalogItem, CatalogItemInput } from '../types/catalog'
import { AnalyticsEventType, AnalyticsSummary } from '../types/analytics'
import { OrderRecord, OrderStatus, OrderSubmitInput } from '../types/order'

export interface AuthStatusResponse {
  available: boolean
  authenticated: boolean
  username: string | null
  dbConfigured: boolean
  dbConnected: boolean
  dbError: string | null
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown> | null> {
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) {
    return null
  }
  try {
    return (await res.json()) as Record<string, unknown>
  } catch {
    return null
  }
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  try {
    const res = await fetch(`/api/auth.php?_t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
    const data = await parseJsonSafe(res)
    if (!data || !('authenticated' in data)) {
      return {
        available: false,
        authenticated: false,
        username: null,
        dbConfigured: false,
        dbConnected: false,
        dbError: null,
      }
    }
    return {
      available: true,
      authenticated: Boolean(data.authenticated),
      username: data.username ? String(data.username) : null,
      dbConfigured: Boolean(data.dbConfigured),
      dbConnected: Boolean(data.dbConnected),
      dbError: data.dbError ? String(data.dbError) : null,
    }
  } catch {
    return {
      available: false,
      authenticated: false,
      username: null,
      dbConfigured: false,
      dbConnected: false,
      dbError: null,
    }
  }
}

export async function loginAdminApi(
  username: string,
  password: string,
): Promise<{ ok: boolean; username?: string; error?: string }> {
  const res = await fetch('/api/auth.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', username, password }),
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      error: data?.error ? String(data.error) : 'ورود ناموفق بود.',
    }
  }
  return {
    ok: true,
    username: data.username ? String(data.username) : username,
  }
}

export async function logoutAdminApi(): Promise<void> {
  try {
    await fetch('/api/auth.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    })
  } catch {
    // Ignore logout error
  }
}

export async function fetchCatalogFromApi(
  siteId: string,
): Promise<{
  available: boolean
  dbReady: boolean
  items?: CatalogItem[]
  error?: string
}> {
  try {
    const res = await fetch(
      `/api/catalog.php?siteId=${encodeURIComponent(siteId)}&_t=${Date.now()}`,
      {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      },
    )
    const data = await parseJsonSafe(res)
    if (!data) {
      return { available: false, dbReady: false }
    }
    if (!res.ok || !data.ok) {
      return {
        available: true,
        dbReady: Boolean(data.dbReady),
        error: data.error ? String(data.error) : 'خطا در دریافت کاتالوگ از سرور.',
      }
    }
    return {
      available: true,
      dbReady: true,
      items: Array.isArray(data.items) ? (data.items as CatalogItem[]) : [],
    }
  } catch {
    return { available: false, dbReady: false }
  }
}

export async function createCatalogItemApi(
  siteId: string,
  input: CatalogItemInput,
): Promise<{ ok: boolean; item?: CatalogItem; error?: string }> {
  const res = await fetch('/api/catalog.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create', siteId, item: input }),
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok || !data.item) {
    return {
      ok: false,
      error: data?.error ? String(data.error) : 'ثبت آیتم در سرور ناموفق بود.',
    }
  }
  return { ok: true, item: data.item as CatalogItem }
}

export async function updateCatalogItemApi(
  siteId: string,
  id: string,
  input: Partial<CatalogItemInput>,
): Promise<{ ok: boolean; item?: CatalogItem; error?: string }> {
  const res = await fetch('/api/catalog.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'update', siteId, id, item: input }),
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok || !data.item) {
    return {
      ok: false,
      error: data?.error ? String(data.error) : 'به‌روزرسانی آیتم در سرور ناموفق بود.',
    }
  }
  return { ok: true, item: data.item as CatalogItem }
}

export async function deleteCatalogItemApi(
  siteId: string,
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('/api/catalog.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'delete', siteId, id }),
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      error: data?.error ? String(data.error) : 'حذف آیتم از سرور ناموفق بود.',
    }
  }
  return { ok: true }
}

export async function seedCatalogApi(
  siteId: string,
  items: CatalogItem[],
): Promise<{ ok: boolean; inserted?: number; error?: string }> {
  const res = await fetch('/api/catalog.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'seed', siteId, items }),
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      error: data?.error ? String(data.error) : 'ثبت اقلام نمونه ناموفق بود.',
    }
  }
  return {
    ok: true,
    inserted: typeof data.inserted === 'number' ? data.inserted : items.length,
  }
}

export async function uploadImageApi(
  file: File,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch('/api/upload.php', {
    method: 'POST',
    credentials: 'same-origin',
    body: formData,
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok || !data.url) {
    const fallbackError =
      res.status === 413
        ? 'حجم تصویر بیشتر از سقف مجاز سرور است.'
        : res.status === 401
          ? 'نشست مدیریت منقضی شده؛ دوباره وارد پنل /admin شوید.'
          : `آپلود تصویر ناموفق بود (کد ${res.status}).`
    return {
      ok: false,
      error: data?.error ? String(data.error) : fallbackError,
    }
  }
  return { ok: true, url: String(data.url) }
}

export async function submitOrderApi(
  siteId: string,
  order: OrderSubmitInput,
): Promise<{ ok: boolean; available: boolean; order?: OrderRecord; error?: string }> {
  try {
    const res = await fetch('/api/orders.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'submit', siteId, order }),
    })
    const data = await parseJsonSafe(res)
    if (!data) {
      return { ok: false, available: false }
    }
    if (!res.ok || !data.ok || !data.order) {
      return {
        ok: false,
        available: true,
        error: data.error ? String(data.error) : 'ثبت سفارش با خطا مواجه شد.',
      }
    }
    return { ok: true, available: true, order: data.order as OrderRecord }
  } catch {
    return { ok: false, available: false }
  }
}

export async function fetchOrdersApi(
  siteId: string,
): Promise<{ ok: boolean; orders?: OrderRecord[]; error?: string }> {
  try {
    const res = await fetch(
      `/api/orders.php?siteId=${encodeURIComponent(siteId)}&_t=${Date.now()}`,
      {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      },
    )
    const data = await parseJsonSafe(res)
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.error ? String(data.error) : 'دریافت سفارش‌ها ناموفق بود.',
      }
    }
    return {
      ok: true,
      orders: Array.isArray(data.orders) ? (data.orders as OrderRecord[]) : [],
    }
  } catch {
    return { ok: false, error: 'ارتباط با سرور سفارش‌ها برقرار نشد.' }
  }
}

export async function updateOrderStatusApi(
  siteId: string,
  id: string,
  status: OrderStatus,
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('/api/orders.php', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'update_status', siteId, id, status }),
  })
  const data = await parseJsonSafe(res)
  if (!res.ok || !data?.ok) {
    return {
      ok: false,
      error: data?.error ? String(data.error) : 'تغییر وضعیت سفارش ناموفق بود.',
    }
  }
  return { ok: true }
}

export async function trackAnalyticsApi(
  siteId: string,
  targetId: string,
  event: AnalyticsEventType,
): Promise<void> {
  try {
    await fetch('/api/analytics.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteId, targetId, event }),
    })
  } catch {
    // Analytics failure should never disrupt UX
  }
}

export async function fetchAnalyticsSummaryApi(
  siteId: string,
): Promise<{ ok: boolean; summary?: AnalyticsSummary }> {
  try {
    const res = await fetch(
      `/api/analytics.php?siteId=${encodeURIComponent(siteId)}&_t=${Date.now()}`,
      {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      },
    )
    const data = await parseJsonSafe(res)
    if (!res.ok || !data?.ok || !data.summary) {
      return { ok: false }
    }
    return { ok: true, summary: data.summary as AnalyticsSummary }
  } catch {
    return { ok: false }
  }
}
