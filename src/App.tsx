import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CartDrawer } from './components/CartDrawer'
import { ConciergeModal } from './components/ConciergeModal'
import { FloatingSocialDock } from './components/FloatingSocialDock'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import { ToastStack } from './components/farsify/toast-stack'
import { CartProvider, useCart } from './context/CartContext'
import { CatalogProvider } from './context/CatalogContext'
import { SiteConfigProvider } from './context/SiteConfigContext'
import { AdminPage } from './pages/AdminPage'
import { CatalogPage } from './pages/CatalogPage'
import { HomePage } from './pages/HomePage'
import { ItemDetailPage } from './pages/ItemDetailPage'
import { PriceListPage } from './pages/PriceListPage'

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '')
      const raf = requestAnimationFrame(() => {
        const el = document.getElementById(targetId)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      })
      return () => cancelAnimationFrame(raf)
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

function CartToastOverlay() {
  const { toasts, openDrawer } = useCart()
  if (toasts.length === 0) return null
  return (
    <div className="fixed bottom-4 right-4 z-50 pointer-events-auto">
      <ToastStack
        toasts={toasts}
        maxVisible={1}
        surfaceColor="#0F4C3A"
        textColor="#FFFFFF"
        bodyColor="#E5ECE8"
        successColor="#E3773D"
        onAction={() => openDrawer()}
      />
    </div>
  )
}

export function App() {
  const [conciergeOpen, setConciergeOpen] = useState(false)

  return (
    <SiteConfigProvider>
      <CatalogProvider>
        <CartProvider>
          <div className="min-h-dvh flex flex-col bg-ivory text-charcoal">
            <ScrollManager />
            <Navbar />

            <main className="flex-1">
              <Routes>
                <Route
                  path="/"
                  element={<HomePage onOpenConcierge={() => setConciergeOpen(true)} />}
                />
                <Route
                  path="/supermarket"
                  element={<CatalogPage departmentId="supermarket" />}
                />
                <Route
                  path="/home-appliances"
                  element={<CatalogPage departmentId="home-appliances" />}
                />
                <Route
                  path="/cafe-restaurant"
                  element={<CatalogPage departmentId="cafe-restaurant" />}
                />
                <Route
                  path="/bbq-villa"
                  element={<Navigate to="/services" replace />}
                />
                <Route
                  path="/services"
                  element={<CatalogPage departmentId="services" />}
                />
                <Route path="/shop" element={<CatalogPage defaultKind="product" />} />
                <Route path="/catalog" element={<CatalogPage defaultKind="all" />} />
                <Route path="/price-list" element={<PriceListPage />} />
                <Route path="/items/:slug" element={<ItemDetailPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route
                  path="*"
                  element={<HomePage onOpenConcierge={() => setConciergeOpen(true)} />}
                />
              </Routes>
            </main>

            <Footer onOpenConcierge={() => setConciergeOpen(true)} />
            <FloatingSocialDock />
            <CartToastOverlay />
            <CartDrawer />
            <ConciergeModal
              open={conciergeOpen}
              onClose={() => setConciergeOpen(false)}
            />
          </div>
        </CartProvider>
      </CatalogProvider>
    </SiteConfigProvider>
  )
}

export default App
