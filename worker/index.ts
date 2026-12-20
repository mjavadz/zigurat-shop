import type { AnalyticsEventType, AnalyticsSummary } from '../src/types/analytics'
import type { CatalogItem } from '../src/types/catalog'
import type { OrderRecord, OrderStatus, PaymentMethod } from '../src/types/order'

type OrderItem = OrderRecord['items'][number]

const DEFAULT_SITE_ID = 'zigurat-zafaraniyeh'
const SESSION_COOKIE_NAME = 'zigurat_admin_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

interface CatalogRow {
  id: string
  site_id: string
  slug: string
  sku: string
  kind: CatalogItem['kind']
  category: CatalogItem['category']
  title: string
  subtitle: string
  unit_label: string
  price_toman: number
  delivery_estimate: string
  featured: number
  in_stock: number
  is_demo: number
  images_json: string
  description: string
  includes_json: string
  zone_note: string | null
  created_at: string
  updated_at: string
}

interface OrderRow {
  id: string
  site_id: string
  order_code: string
  customer_name: string
  customer_phone: string
  zafaranieh_zone: string
  villa_address: string
  preferred_date_label: string
  preferred_slot: string
  payment_method: PaymentMethod
  notes: string
  items_json: string
  total_toman: number
  status: OrderStatus
  created_at: string
  updated_at: string
}

interface AnalyticsAggRow {
  totalViews: number | null
  totalCartAdds: number | null
  totalPhoneClicks: number | null
  totalWhatsappClicks: number | null
}

interface AnalyticsTopRow {
  target_id: string
  views: number
}

interface SessionPayload {
  sub: string
  exp: number
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

function parseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw) return fallback
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : fallback
  } catch {
    return fallback
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4)
    const binary = atob(padded)
    const out = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i)
    }
    return out
  } catch {
    return null
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

async function signSessionToken(username: string, secret: string): Promise<string> {
  const payload: SessionPayload = {
    sub: username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  }
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  const key = await importHmacKey(secret)
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(encodedPayload),
  )
  return `${encodedPayload}.${toBase64Url(new Uint8Array(signature))}`
}

async function verifySessionToken(token: string, secret: string): Promise<string | null> {
  const dotIdx = token.indexOf('.')
  if (dotIdx <= 0) return null
  const encodedPayload = token.slice(0, dotIdx)
  const sigBytes = fromBase64Url(token.slice(dotIdx + 1))
  if (!sigBytes) return null

  const key = await importHmacKey(secret)
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(encodedPayload),
  )
  if (!valid) return null

  const payloadBytes = fromBase64Url(encodedPayload)
  if (!payloadBytes) return null
  try {
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload
    if (!payload.sub || typeof payload.exp !== 'number') return null
    if (payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload.sub
  } catch {
    return null
  }
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ])
  return crypto.subtle.timingSafeEqual(hashA, hashB)
}

function getCookie(request: Request, name: string): string | null {
  const raw = request.headers.get('Cookie')
  if (!raw) return null
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    if (part.slice(0, eq).trim() === name) {
      return decodeURIComponent(part.slice(eq + 1).trim())
    }
  }
  return null
}

async function getAuthenticatedAdmin(request: Request, env: Env): Promise<string | null> {
  if (!env.APP_SECRET) return null
  const token = getCookie(request, SESSION_COOKIE_NAME)
  if (!token) return null
  return verifySessionToken(token, env.APP_SECRET)
}

function buildSessionCookie(token: string | null, isHttps: boolean): string {
  const parts = [`${SESSION_COOKIE_NAME}=${token ? encodeURIComponent(token) : ''}`, 'Path=/', 'HttpOnly', 'SameSite=Lax']
  if (isHttps) parts.push('Secure')
  parts.push(token ? `Max-Age=${SESSION_TTL_SECONDS}` : 'Max-Age=0')
  return parts.join('; ')
}

function mapCatalogRow(row: CatalogRow): CatalogItem {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    kind: row.kind,
    category: row.category,
    title: row.title,
    subtitle: row.subtitle,
    unitLabel: row.unit_label,
    priceToman: Number(row.price_toman) || 0,
    deliveryEstimate: row.delivery_estimate,
    featured: Boolean(row.featured),
    inStock: Boolean(row.in_stock),
    isDemo: Boolean(row.is_demo),
    images: parseJsonArray<string>(row.images_json),
    description: row.description,
    includes: parseJsonArray<string>(row.includes_json),
    zoneNote: row.zone_note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapOrderRow(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    orderCode: row.order_code,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    zafaraniehZone: row.zafaranieh_zone,
    villaAddress: row.villa_address,
    preferredDateLabel: row.preferred_date_label,
    preferredSlot: row.preferred_slot,
    paymentMethod: row.payment_method,
    notes: row.notes,
    items: parseJsonArray<OrderItem>(row.items_json),
    totalToman: Number(row.total_toman) || 0,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function bindCatalogUpsert(db: D1Database, siteId: string, item: CatalogItem): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO catalog_items (
        id, site_id, slug, sku, kind, category, title, subtitle, unit_label,
        price_toman, delivery_estimate, featured, in_stock, is_demo,
        images_json, description, includes_json, zone_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        site_id = excluded.site_id,
        slug = excluded.slug,
        sku = excluded.sku,
        kind = excluded.kind,
        category = excluded.category,
        title = excluded.title,
        subtitle = excluded.subtitle,
        unit_label = excluded.unit_label,
        price_toman = excluded.price_toman,
        delivery_estimate = excluded.delivery_estimate,
        featured = excluded.featured,
        in_stock = excluded.in_stock,
        is_demo = excluded.is_demo,
        images_json = excluded.images_json,
        description = excluded.description,
        includes_json = excluded.includes_json,
        zone_note = excluded.zone_note,
        updated_at = excluded.updated_at`,
    )
    .bind(
      item.id,
      siteId,
      item.slug,
      item.sku || '',
      item.kind,
      item.category,
      item.title,
      item.subtitle || '',
      item.unitLabel || '',
      Math.max(0, Math.round(Number(item.priceToman) || 0)),
      item.deliveryEstimate || '',
      item.featured ? 1 : 0,
      item.inStock ? 1 : 0,
      item.isDemo ? 1 : 0,
      JSON.stringify(item.images || []),
      item.description || '',
      JSON.stringify(item.includes || []),
      item.zoneNote ?? null,
      item.createdAt || new Date().toISOString(),
      item.updatedAt || new Date().toISOString(),
    )
}

function slugifyTitle(title: string, fallbackPrefix = 'item'): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
  return ascii || `${fallbackPrefix}-${Date.now()}`
}

async function handleAuth(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'GET') {
    let dbConnected = false
    let dbError: string | null = null
    try {
      await env.DB.prepare('SELECT 1 AS ok').first()
      dbConnected = true
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database connection failed'
    }
    const username = await getAuthenticatedAdmin(request, env)
    return jsonResponse({
      ok: true,
      authenticated: Boolean(username),
      username,
      dbConfigured: Boolean(env.DB),
      dbConnected,
      dbError,
    })
  }

  if (request.method === 'POST') {
    const body = await parseJsonBody<{ action?: string; username?: string; password?: string }>(request)
    if (!body) {
      return jsonResponse({ ok: false, error: 'فرمت درخواست نامعتبر است.' }, 400)
    }
    const isHttps = url.protocol === 'https:'

    if (body.action === 'logout') {
      return jsonResponse(
        { ok: true, authenticated: false, username: null },
        200,
        { 'Set-Cookie': buildSessionCookie(null, isHttps) },
      )
    }

    if (body.action === 'login') {
      if (!env.ADMIN_PASSWORD || !env.APP_SECRET) {
        console.error(JSON.stringify({ event: 'auth_misconfigured', hasSecret: Boolean(env.APP_SECRET) }))
        return jsonResponse(
          { ok: false, authenticated: false, error: 'تنظیمات امنیتی سرور کامل نیست.' },
          500,
        )
      }

      const expectedUser = env.ADMIN_USERNAME || 'admin'
      const [userOk, passOk] = await Promise.all([
        constantTimeEqual(String(body.username || ''), expectedUser),
        constantTimeEqual(String(body.password || ''), env.ADMIN_PASSWORD),
      ])

      if (!userOk || !passOk) {
        return jsonResponse(
          { ok: false, authenticated: false, error: 'نام کاربری یا رمز عبور اشتباه است.' },
          401,
        )
      }

      const token = await signSessionToken(expectedUser, env.APP_SECRET)
      return jsonResponse(
        { ok: true, authenticated: true, username: expectedUser },
        200,
        { 'Set-Cookie': buildSessionCookie(token, isHttps) },
      )
    }

    return jsonResponse({ ok: false, error: 'عملیات نامعتبر است.' }, 400)
  }

  return jsonResponse({ ok: false, error: 'Method not allowed' }, 405)
}

async function handleCatalog(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'GET') {
    const siteId = url.searchParams.get('siteId') || DEFAULT_SITE_ID
    const { results } = await env.DB.prepare(
      'SELECT * FROM catalog_items WHERE site_id = ? ORDER BY featured DESC, updated_at DESC',
    )
      .bind(siteId)
      .all<CatalogRow>()
    return jsonResponse({
      ok: true,
      dbReady: true,
      items: (results || []).map(mapCatalogRow),
    })
  }

  if (request.method === 'POST') {
    const admin = await getAuthenticatedAdmin(request, env)
    if (!admin) {
      return jsonResponse({ ok: false, error: 'ابتدا وارد پنل مدیریت شوید.' }, 401)
    }

    const body = await parseJsonBody<{
      action?: string
      siteId?: string
      id?: string
      force?: boolean
      item?: Partial<CatalogItem>
      items?: CatalogItem[]
    }>(request)
    if (!body) {
      return jsonResponse({ ok: false, error: 'داده نامعتبر است.' }, 400)
    }

    const siteId = body.siteId || DEFAULT_SITE_ID

    if (body.action === 'seed') {
      const countRow = await env.DB.prepare(
        'SELECT COUNT(*) AS cnt FROM catalog_items WHERE site_id = ?',
      )
        .bind(siteId)
        .first<{ cnt: number }>()

      if ((countRow?.cnt ?? 0) > 0 && !body.force) {
        return jsonResponse({ ok: true, inserted: 0 })
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        return jsonResponse({ ok: false, error: 'لیست اقلام اولیه ارسال نشده است.' }, 400)
      }
      const stmts = body.items.map((it) => bindCatalogUpsert(env.DB, siteId, it))
      await env.DB.batch(stmts)
      return jsonResponse({ ok: true, inserted: stmts.length })
    }

    if (body.action === 'create') {
      const raw = body.item
      if (!raw || !raw.title) {
        return jsonResponse({ ok: false, error: 'عنوان کالا یا خدمت الزامی است.' }, 400)
      }
      const now = new Date().toISOString()
      const item: CatalogItem = {
        id: raw.id || `zg-${crypto.randomUUID().slice(0, 8)}`,
        slug: raw.slug || slugifyTitle(raw.title),
        sku: raw.sku || `ZG-${String(Date.now()).slice(-4)}`,
        kind: raw.kind === 'service' ? 'service' : 'product',
        category: raw.category || 'supermarket_pantry',
        title: raw.title,
        subtitle: raw.subtitle || '',
        unitLabel: raw.unitLabel || '',
        priceToman: Math.max(0, Math.round(Number(raw.priceToman) || 0)),
        deliveryEstimate: raw.deliveryEstimate || 'ارسال هماهنگ‌شده',
        featured: Boolean(raw.featured),
        inStock: raw.inStock !== false,
        isDemo: false,
        images: Array.isArray(raw.images) ? raw.images : [],
        description: raw.description || '',
        includes: Array.isArray(raw.includes) ? raw.includes : [],
        zoneNote: raw.zoneNote || '',
        createdAt: now,
        updatedAt: now,
      }
      await bindCatalogUpsert(env.DB, siteId, item).run()
      return jsonResponse({ ok: true, item }, 201)
    }

    if (body.action === 'update') {
      const targetId = body.id || body.item?.id
      if (!targetId || !body.item) {
        return jsonResponse({ ok: false, error: 'شناسه آیتم برای ویرایش مشخص نیست.' }, 400)
      }
      const existing = await env.DB.prepare(
        'SELECT * FROM catalog_items WHERE id = ? AND site_id = ?',
      )
        .bind(targetId, siteId)
        .first<CatalogRow>()
      if (!existing) {
        return jsonResponse({ ok: false, error: 'آیتم مورد نظر پیدا نشد.' }, 404)
      }
      const merged: CatalogItem = {
        ...mapCatalogRow(existing),
        ...body.item,
        id: existing.id,
        updatedAt: new Date().toISOString(),
      }
      await bindCatalogUpsert(env.DB, siteId, merged).run()
      return jsonResponse({ ok: true, item: merged })
    }

    if (body.action === 'delete') {
      if (!body.id) {
        return jsonResponse({ ok: false, error: 'شناسه آیتم مشخص نیست.' }, 400)
      }
      await env.DB.prepare('DELETE FROM catalog_items WHERE id = ? AND site_id = ?')
        .bind(body.id, siteId)
        .run()
      return jsonResponse({ ok: true })
    }

    return jsonResponse({ ok: false, error: 'عملیات نامعتبر است.' }, 400)
  }

  return jsonResponse({ ok: false, error: 'Method not allowed' }, 405)
}

async function handleOrders(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'GET') {
    const admin = await getAuthenticatedAdmin(request, env)
    if (!admin) {
      return jsonResponse({ ok: false, error: 'ابتدا وارد پنل مدیریت شوید.' }, 401)
    }
    const siteId = url.searchParams.get('siteId') || DEFAULT_SITE_ID
    const { results } = await env.DB.prepare(
      'SELECT * FROM orders WHERE site_id = ? ORDER BY created_at DESC LIMIT 200',
    )
      .bind(siteId)
      .all<OrderRow>()
    return jsonResponse({ ok: true, orders: (results || []).map(mapOrderRow) })
  }

  if (request.method === 'POST') {
    const body = await parseJsonBody<{
      action?: string
      siteId?: string
      id?: string
      status?: OrderStatus
      order?: Partial<OrderRecord>
    }>(request)
    if (!body) {
      return jsonResponse({ ok: false, error: 'فرمت درخواست نامعتبر است.' }, 400)
    }
    const siteId = body.siteId || DEFAULT_SITE_ID

    if (body.action === 'submit') {
      const payload = body.order
      if (
        !payload ||
        !payload.customerName?.trim() ||
        !payload.customerPhone?.trim() ||
        !payload.villaAddress?.trim() ||
        !Array.isArray(payload.items) ||
        payload.items.length === 0
      ) {
        return jsonResponse(
          { ok: false, error: 'نام، شماره تماس، آدرس ویلا و حداقل یک قلم سفارش الزامی است.' },
          400,
        )
      }

      const now = new Date().toISOString()
      const randBytes = new Uint32Array(1)
      crypto.getRandomValues(randBytes)
      const orderCode = `ZG-${10000 + (randBytes[0] % 90000)}`
      const order: OrderRecord = {
        id: `ord-${crypto.randomUUID().slice(0, 10)}`,
        orderCode,
        customerName: payload.customerName.trim(),
        customerPhone: payload.customerPhone.trim(),
        zafaraniehZone: payload.zafaraniehZone || '',
        villaAddress: payload.villaAddress.trim(),
        preferredDateLabel: payload.preferredDateLabel || '',
        preferredSlot: payload.preferredSlot || '',
        paymentMethod: payload.paymentMethod || 'pos_on_delivery',
        notes: (payload.notes || '').trim(),
        items: payload.items,
        totalToman: Math.max(0, Math.round(Number(payload.totalToman) || 0)),
        status: 'new',
        createdAt: now,
        updatedAt: now,
      }

      await env.DB.prepare(
        `INSERT INTO orders (
          id, site_id, order_code, customer_name, customer_phone,
          zafaranieh_zone, villa_address, preferred_date_label, preferred_slot,
          payment_method, notes, items_json, total_toman, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          order.id,
          siteId,
          order.orderCode,
          order.customerName,
          order.customerPhone,
          order.zafaraniehZone,
          order.villaAddress,
          order.preferredDateLabel,
          order.preferredSlot,
          order.paymentMethod,
          order.notes,
          JSON.stringify(order.items),
          order.totalToman,
          order.status,
          order.createdAt,
          order.updatedAt,
        )
        .run()

      return jsonResponse({ ok: true, order }, 201)
    }

    if (body.action === 'update_status') {
      const admin = await getAuthenticatedAdmin(request, env)
      if (!admin) {
        return jsonResponse({ ok: false, error: 'ابتدا وارد پنل مدیریت شوید.' }, 401)
      }
      if (!body.id || !body.status) {
        return jsonResponse({ ok: false, error: 'شناسه سفارش یا وضعیت جدید نامشخص است.' }, 400)
      }
      const now = new Date().toISOString()
      await env.DB.prepare(
        'UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND site_id = ?',
      )
        .bind(body.status, now, body.id, siteId)
        .run()
      return jsonResponse({ ok: true, status: body.status })
    }

    return jsonResponse({ ok: false, error: 'عملیات نامعتبر است.' }, 400)
  }

  return jsonResponse({ ok: false, error: 'Method not allowed' }, 405)
}

async function handleAnalytics(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'POST') {
    const body = await parseJsonBody<{
      siteId?: string
      targetId?: string
      event?: AnalyticsEventType
    }>(request)
    if (!body?.targetId || !body?.event) {
      return jsonResponse({ ok: false, error: 'پارامتر رویداد ناقص است.' }, 400)
    }
    const siteId = body.siteId || DEFAULT_SITE_ID
    const day = new Date().toISOString().slice(0, 10)
    const incView = body.event === 'view' ? 1 : 0
    const incCart = body.event === 'cart_add' ? 1 : 0
    const incPhone = body.event === 'phone_click' ? 1 : 0
    const incWhatsapp = body.event === 'whatsapp_click' ? 1 : 0

    await env.DB.prepare(
      `INSERT INTO analytics_daily (
        site_id, day, target_id, views, cart_adds, phone_clicks, whatsapp_clicks
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(site_id, day, target_id) DO UPDATE SET
        views = views + excluded.views,
        cart_adds = cart_adds + excluded.cart_adds,
        phone_clicks = phone_clicks + excluded.phone_clicks,
        whatsapp_clicks = whatsapp_clicks + excluded.whatsapp_clicks`,
    )
      .bind(siteId, day, body.targetId, incView, incCart, incPhone, incWhatsapp)
      .run()

    return jsonResponse({ ok: true })
  }

  if (request.method === 'GET') {
    const admin = await getAuthenticatedAdmin(request, env)
    if (!admin) {
      return jsonResponse({ ok: false, error: 'ابتدا وارد پنل مدیریت شوید.' }, 401)
    }
    const siteId = url.searchParams.get('siteId') || DEFAULT_SITE_ID

    const [agg, topRes] = await Promise.all([
      env.DB.prepare(
        `SELECT
          COALESCE(SUM(views), 0) AS totalViews,
          COALESCE(SUM(cart_adds), 0) AS totalCartAdds,
          COALESCE(SUM(phone_clicks), 0) AS totalPhoneClicks,
          COALESCE(SUM(whatsapp_clicks), 0) AS totalWhatsappClicks
        FROM analytics_daily WHERE site_id = ?`,
      )
        .bind(siteId)
        .first<AnalyticsAggRow>(),
      env.DB.prepare(
        `SELECT target_id, COALESCE(SUM(views), 0) AS views
        FROM analytics_daily
        WHERE site_id = ?
        GROUP BY target_id
        ORDER BY views DESC
        LIMIT 10`,
      )
        .bind(siteId)
        .all<AnalyticsTopRow>(),
    ])

    const summary: AnalyticsSummary = {
      totalViews: Number(agg?.totalViews ?? 0),
      totalCartAdds: Number(agg?.totalCartAdds ?? 0),
      totalPhoneClicks: Number(agg?.totalPhoneClicks ?? 0),
      totalWhatsappClicks: Number(agg?.totalWhatsappClicks ?? 0),
      topItems: (topRes.results || []).map((r) => ({
        targetId: r.target_id,
        views: Number(r.views || 0),
      })),
    }

    return jsonResponse({ ok: true, summary })
  }

  return jsonResponse({ ok: false, error: 'Method not allowed' }, 405)
}

async function handleSitemap(env: Env, url: URL): Promise<Response> {
  const origin = url.origin
  const { results } = await env.DB.prepare(
    'SELECT slug, updated_at FROM catalog_items WHERE site_id = ? ORDER BY featured DESC, updated_at DESC',
  )
    .bind(DEFAULT_SITE_ID)
    .all<{ slug: string; updated_at: string }>()

  const staticPaths = ['/', '/price-list', '/about']
  const urlsXml = [
    ...staticPaths.map(
      (path) => `<url><loc>${origin}${path}</loc><changefreq>daily</changefreq></url>`,
    ),
    ...(results || []).map(
      (row) =>
        `<url><loc>${origin}/items/${encodeURIComponent(row.slug)}</loc><lastmod>${row.updated_at.slice(0, 10)}</lastmod><changefreq>weekly</changefreq></url>`,
    ),
  ].join('')

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlsXml}</urlset>`,
    {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    },
  )
}

async function handleItemPageMeta(request: Request, env: Env, url: URL): Promise<Response> {
  const slug = decodeURIComponent(url.pathname.slice('/items/'.length).replace(/\/+$/, ''))
  const assetResponse = await env.ASSETS.fetch(new Request(new URL('/', url.origin), request))
  if (!slug || !assetResponse.ok) return assetResponse

  const row = await env.DB.prepare(
    'SELECT title, subtitle, description, images_json FROM catalog_items WHERE site_id = ? AND slug = ? LIMIT 1',
  )
    .bind(DEFAULT_SITE_ID, slug)
    .first<{ title: string; subtitle: string; description: string; images_json: string }>()

  if (!row) return assetResponse

  const pageTitle = `${row.title} | زیگورات شاپ`
  const pageDesc = row.subtitle || row.description || 'زیگورات شاپ — هایپر کالا و هایپرسرویس باغ‌ویلا'
  const images = parseJsonArray<string>(row.images_json)
  const ogImage = images[0]
    ? images[0].startsWith('http')
      ? images[0]
      : `${url.origin}${images[0]}`
    : `${url.origin}/images/hero-villa-lifestyle.webp`

  return new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(pageTitle)
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', pageTitle)
      },
    })
    .on('meta[property="og:description"], meta[name="description"]', {
      element(el) {
        el.setAttribute('content', pageDesc)
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute('content', ogImage)
      },
    })
    .transform(assetResponse)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const { pathname } = url

    try {
      if (pathname === '/api/auth.php') {
        return await handleAuth(request, env, url)
      }
      if (pathname === '/api/catalog.php') {
        return await handleCatalog(request, env, url)
      }
      if (pathname === '/api/orders.php') {
        return await handleOrders(request, env, url)
      }
      if (pathname === '/api/analytics.php') {
        return await handleAnalytics(request, env, url)
      }
      if (pathname === '/api/upload.php') {
        const admin = await getAuthenticatedAdmin(request, env)
        if (!admin) {
          return jsonResponse({ ok: false, error: 'ابتدا وارد پنل مدیریت شوید.' }, 401)
        }
        return jsonResponse(
          {
            ok: false,
            error:
              'آپلود مستقیم فایل فعال نیست؛ لطفاً لینک تصویر را وارد کنید یا تصویر را در مسیر /images قرار دهید.',
          },
          400,
        )
      }
      if (pathname === '/sitemap.xml') {
        return await handleSitemap(env, url)
      }
      if (pathname.startsWith('/items/') && request.method === 'GET') {
        return await handleItemPageMeta(request, env, url)
      }

      return await env.ASSETS.fetch(request)
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'worker_unhandled_error',
          path: pathname,
          message: err instanceof Error ? err.message : String(err),
        }),
      )
      if (pathname.startsWith('/api/')) {
        return jsonResponse({ ok: false, error: 'خطای داخلی سرور رخ داد.' }, 500)
      }
      return new Response('Internal Server Error', { status: 500 })
    }
  },
} satisfies ExportedHandler<Env>
