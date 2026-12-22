import { useEffect, useState } from 'react'
import {
  Database,
  LogOut,
  PackagePlus,
  Pencil,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { AdminAnalyticsPanel } from '../components/AdminAnalyticsPanel'
import { AdminLoginForm } from '../components/AdminLoginForm'
import { AdminOrdersPanel } from '../components/AdminOrdersPanel'
import { CatalogEditorForm } from '../components/CatalogEditorForm'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useCatalog } from '../context/CatalogContext'
import {
  AuthStatusResponse,
  fetchAuthStatus,
  logoutAdminApi,
} from '../services/api'
import {
  CATEGORY_LABELS,
  CatalogItem,
  KIND_LABELS,
} from '../types/catalog'
import { formatToman, toPersianDigits } from '../utils/format'

type AdminTab = 'catalog' | 'orders' | 'analytics'

export function AdminPage() {
  const {
    items,
    serverConnected,
    usingDemoFallback,
    addItem,
    updateItem,
    removeItem,
    seedInitialCatalog,
  } = useCatalog()

  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null)
  const [activeTab, setActiveTab] = useState<AdminTab>('catalog')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<CatalogItem | undefined>(
    undefined,
  )
  const [deletingItem, setDeletingItem] = useState<CatalogItem | undefined>(
    undefined,
  )
  const [seeding, setSeeding] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [adminQuery, setAdminQuery] = useState('')

  useEffect(() => {
    void fetchAuthStatus().then(setAuthStatus)
  }, [])

  const isLocalNoBackend = authStatus !== null && !authStatus.available
  const isAuthenticated =
    isLocalNoBackend || Boolean(authStatus?.authenticated)

  const handleLogout = async () => {
    await logoutAdminApi()
    setAuthStatus((prev) =>
      prev ? { ...prev, authenticated: false, username: null } : prev,
    )
  }

  const handleSeed = async () => {
    setSeeding(true)
    setNotice(null)
    const res = await seedInitialCatalog()
    setSeeding(false)
    if (res.ok) {
      const count = res.inserted ?? 0
      setNotice(
        count > 0
          ? `${toPersianDigits(count)} کالا و سرویس پیشفرض به دیتابیس اضافه شد.`
          : 'همه اقلام پیشفرض از قبل در دیتابیس ثبت شده‌اند.',
      )
    } else {
      setNotice(res.error || 'ثبت اقلام پیشفرض ناموفق بود.')
    }
  }

  const normalizedAdminQuery = adminQuery.trim().toLowerCase()
  const filteredAdminItems = normalizedAdminQuery
    ? items.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedAdminQuery) ||
          item.sku.toLowerCase().includes(normalizedAdminQuery) ||
          CATEGORY_LABELS[item.category].toLowerCase().includes(normalizedAdminQuery),
      )
    : items

  if (authStatus === null) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-charcoal-muted">
        در حال بررسی وضعیت پنل مدیریت...
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="px-4">
        <AdminLoginForm
          dbError={authStatus.dbError}
          onSuccess={(username) =>
            setAuthStatus((prev) =>
              prev ? { ...prev, authenticated: true, username } : prev,
            )
          }
        />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-ivory-light border border-forest/15 rounded-sm p-5">
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold text-forest">
            مدیریت فروشگاه زیگورات شاپ
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
            <span className="inline-flex items-center gap-1.5">
              <Database className="size-3.5 text-gold-dark" aria-hidden="true" />
              {serverConnected
                ? 'متصل به دیتابیس MySQL هاست'
                : 'حالت پیش‌نمایش محلی (بدون اتصال به PHP/MySQL)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {serverConnected && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="min-h-10 px-3.5 sm:px-4 inline-flex items-center gap-1.5 bg-gold hover:bg-gold-dark text-ivory-light text-xs font-bold rounded-md cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              {seeding ? 'در حال ثبت...' : 'افزودن اقلام پیشفرض'}
            </button>
          )}
          {!isLocalNoBackend && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="min-h-10 px-3.5 sm:px-4 inline-flex items-center gap-1.5 border border-forest/20 text-forest text-xs font-semibold rounded-md hover:bg-ivory cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              خروج
            </button>
          )}
        </div>
      </header>

      {usingDemoFallback && serverConnected && (
        <div
          role="alert"
          className="p-3.5 bg-gold/10 border border-gold/40 rounded-md text-xs sm:text-sm text-forest font-medium"
        >
          دیتابیس MySQL فعلاً خالی است و این اقلام صرفاً پیش‌نمایش هستند. با زدن دکمه{' '}
          <strong>«افزودن اقلام پیشفرض»</strong> یا ثبت اولین کالای جدید، هر ۴۶ مورد به‌صورت خودکار در دیتابیس ذخیره می‌شوند.
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-3.5 bg-ivory-light border border-gold/40 rounded-sm text-xs sm:text-sm text-forest font-medium"
        >
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-forest/15 pb-3 overflow-x-auto">
        {(
          [
            ['catalog', 'کالاها و خدمات'],
            ['orders', 'سفارش‌ها و رزروها'],
            ['analytics', 'آمار بازدید'],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`min-h-10 sm:min-h-11 px-4 sm:px-5 text-xs sm:text-sm font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === tabKey
                ? 'bg-forest text-ivory-light'
                : 'bg-ivory-light text-forest border border-forest/15 hover:bg-ivory'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'catalog' && (
        <div className="space-y-6">
          {editorOpen ? (
            <CatalogEditorForm
              initialItem={editingItem}
              serverConnected={serverConnected}
              onCancel={() => {
                setEditorOpen(false)
                setEditingItem(undefined)
              }}
              onSave={async (input) => {
                const res = editingItem
                  ? await updateItem(editingItem.id, input)
                  : await addItem(input)
                if (res.ok) {
                  setEditorOpen(false)
                  setEditingItem(undefined)
                }
                return res
              }}
            />
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 sm:max-w-sm">
                <label htmlFor="admin-search" className="visually-hidden">
                  جستجو در کاتالوگ
                </label>
                <Search
                  className="size-4 text-charcoal-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-search"
                  type="search"
                  value={adminQuery}
                  onChange={(e) => setAdminQuery(e.target.value)}
                  placeholder="جستجوی نام، کد یا دسته..."
                  className="w-full min-h-11 pr-9 pl-3 bg-ivory-light border border-forest/15 rounded-md text-sm"
                />
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-xs sm:text-sm text-charcoal-muted whitespace-nowrap">
                  {toPersianDigits(filteredAdminItems.length)} مورد
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(undefined)
                    setEditorOpen(true)
                  }}
                  className="min-h-11 px-4 sm:px-5 inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-ivory-light text-xs sm:text-sm font-bold rounded-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PackagePlus className="size-4 shrink-0" aria-hidden="true" />
                  افزودن کالا یا سرویس
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAdminItems.map((item) => (
              <article
                key={item.id}
                className="p-4 bg-ivory-light border border-forest/12 rounded-sm flex flex-col justify-between gap-4"
              >
                <div className="flex gap-3">
                  <img
                    src={item.images[0] || '/images/hero-villa-lifestyle.webp'}
                    alt={item.title}
                    width={80}
                    height={64}
                    loading="lazy"
                    className="w-20 h-16 object-cover rounded-sm shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 bg-forest/10 text-forest rounded-sm font-semibold">
                        {KIND_LABELS[item.kind]}
                      </span>
                      <span className="px-2 py-0.5 bg-ivory text-charcoal-muted rounded-sm">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                    </div>
                    <h2 className="text-sm font-bold text-forest line-clamp-2">
                      {item.title}
                    </h2>
                    <div className="text-xs font-extrabold text-gold-dark tabular-nums whitespace-nowrap">
                      {formatToman(item.priceToman)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-forest/10">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(item)
                      setEditorOpen(true)
                    }}
                    className="min-h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold border border-forest/20 text-forest rounded-md hover:bg-ivory cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
                    ویرایش
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingItem(item)}
                    className="min-h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold border border-[#7D2E2E]/30 text-[#7D2E2E] rounded-md hover:bg-[#FCE8E6] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
                    حذف
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <AdminOrdersPanel serverConnected={serverConnected} />
      )}

      {activeTab === 'analytics' && (
        <AdminAnalyticsPanel items={items} serverConnected={serverConnected} />
      )}

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="حذف از کاتالوگ"
        description={`آیا مطمئن هستید که می‌خواهید «${deletingItem?.title || ''}» را حذف کنید؟ این عملیات قابل بازگشت نیست.`}
        confirmLabel="بله، حذف شود"
        onCancel={() => setDeletingItem(undefined)}
        onConfirm={() => {
          if (deletingItem) {
            void removeItem(deletingItem.id)
          }
          setDeletingItem(undefined)
        }}
      />
    </div>
  )
}
