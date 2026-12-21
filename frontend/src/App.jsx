import { Routes, Route } from 'react-router'
import { useRouteTitle } from './hooks/useRouteTitle.js'
import { useScrollToTop } from './hooks/useScrollToTop.js'
import { useFavicon } from './hooks/useFavicon.js'
import { useAuth } from './hooks/useAuth.js'
import OrderAlerts from './components/OrderAlerts.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import HomePage from './pages/public/HomePage.jsx'
import CatalogPage from './pages/public/CatalogPage.jsx'
import ProductDetailPage from './pages/public/ProductDetailPage.jsx'
import PromotionsPage from './pages/public/PromotionsPage.jsx'
import CartPage from './pages/public/CartPage.jsx'
import CheckoutPage from './pages/public/CheckoutPage.jsx'
import OrderPlacedPage from './pages/public/OrderPlacedPage.jsx'
import MyOrdersPage from './pages/public/MyOrdersPage.jsx'
import MyOrderDetailPage from './pages/public/MyOrderDetailPage.jsx'
import LoginPage from './pages/public/LoginPage.jsx'
import RegisterPage from './pages/public/RegisterPage.jsx'
import AccessDeniedPage from './pages/public/AccessDeniedPage.jsx'
import NotFoundPage from './pages/public/NotFoundPage.jsx'
import PrivacyPage from './pages/public/PrivacyPage.jsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx'
import AdminProductFormPage from './pages/admin/AdminProductFormPage.jsx'
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx'
import AdminCategoryFormPage from './pages/admin/AdminCategoryFormPage.jsx'
import AdminOrganizePage from './pages/admin/AdminOrganizePage.jsx'
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx'
import AdminOrderFormPage from './pages/admin/AdminOrderFormPage.jsx'
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage.jsx'
import AdminNeighborhoodsPage from './pages/admin/AdminNeighborhoodsPage.jsx'
import AdminNeighborhoodFormPage from './pages/admin/AdminNeighborhoodFormPage.jsx'
import AdminCouponsPage from './pages/admin/AdminCouponsPage.jsx'
import AdminCouponFormPage from './pages/admin/AdminCouponFormPage.jsx'
import AdminHoursPage from './pages/admin/AdminHoursPage.jsx'
import AdminStorePage from './pages/admin/AdminStorePage.jsx'
import AdminPrinterPage from './pages/admin/AdminPrinterPage.jsx'
import ChangePasswordPage from './pages/public/ChangePasswordPage.jsx'
import AdminSettingsPage from './pages/admin/AdminSettingsPage.jsx'

function App() {
  useRouteTitle()
  useScrollToTop()
  useFavicon()
  const { isAdmin } = useAuth()

  return (
    <>
      {/* Aviso de pedido novo: toca em qualquer tela, até na loja */}
      {isAdmin && <OrderAlerts />}
      <Routes>
        {/* Rotas públicas: compartilham cabeçalho e rodapé da loja */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/produtos" element={<CatalogPage />} />
          <Route path="/produto/:id" element={<ProductDetailPage />} />
          <Route path="/promocoes" element={<PromotionsPage />} />
          <Route path="/carrinho" element={<CartPage />} />
          <Route path="/finalizar-compra" element={<CheckoutPage />} />
          <Route path="/pedido-realizado" element={<OrderPlacedPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<RegisterPage />} />
          {/* Precisa estar logado (qualquer perfil) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/meus-pedidos" element={<MyOrdersPage />} />
            <Route path="/meus-pedidos/:id" element={<MyOrderDetailPage />} />
            <Route path="/alterar-senha" element={<ChangePasswordPage />} />
          </Route>
          <Route path="/privacidade" element={<PrivacyPage />} />
          <Route path="/acesso-negado" element={<AccessDeniedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Rotas administrativas: só para o perfil "admin" */}
        <Route element={<ProtectedRoute requiredRole="admin" />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route
              path="/admin/produtos"
              element={<AdminProductsPage key="produtos" />}
            />
            <Route
              path="/admin/combos"
              element={<AdminProductsPage key="combos" combo />}
            />
            <Route
              path="/admin/combos/novo"
              element={<AdminProductFormPage key="combo-novo" combo />}
            />
            <Route
              path="/admin/combos/:id/editar"
              element={<AdminProductFormPage key="combo-editar" combo />}
            />
            <Route
              path="/admin/produtos/organizar"
              element={<AdminOrganizePage key="produtos" />}
            />
            <Route
              path="/admin/combos/organizar"
              element={<AdminOrganizePage key="combos" kind="combos" />}
            />
            <Route
              path="/admin/categorias/organizar"
              element={<AdminOrganizePage key="categorias" kind="categorias" />}
            />
            <Route path="/admin/produtos/novo" element={<AdminProductFormPage />} />
            <Route
              path="/admin/produtos/:id/editar"
              element={<AdminProductFormPage />}
            />
            <Route path="/admin/categorias" element={<AdminCategoriesPage />} />
            <Route
              path="/admin/categorias/nova"
              element={<AdminCategoryFormPage />}
            />
            <Route
              path="/admin/categorias/:id/editar"
              element={<AdminCategoryFormPage />}
            />
            <Route path="/admin/pedidos" element={<AdminOrdersPage />} />
            <Route path="/admin/pedidos/novo" element={<AdminOrderFormPage />} />
            <Route path="/admin/pedidos/:id/editar" element={<AdminOrderFormPage />} />
            <Route path="/admin/pedidos/:id" element={<AdminOrderDetailPage />} />
            <Route path="/admin/bairros" element={<AdminNeighborhoodsPage />} />
            <Route
              path="/admin/bairros/novo"
              element={<AdminNeighborhoodFormPage />}
            />
            <Route
              path="/admin/bairros/:id/editar"
              element={<AdminNeighborhoodFormPage />}
            />
            <Route path="/admin/cupons" element={<AdminCouponsPage />} />
            <Route path="/admin/cupons/novo" element={<AdminCouponFormPage />} />
            <Route
              path="/admin/cupons/:id/editar"
              element={<AdminCouponFormPage />}
            />
            <Route path="/admin/horarios" element={<AdminHoursPage />} />
            <Route path="/admin/loja" element={<AdminStorePage />} />
            <Route path="/admin/impressora" element={<AdminPrinterPage />} />
            <Route path="/admin/senha" element={<ChangePasswordPage />} />
            <Route path="/admin/configuracoes" element={<AdminSettingsPage />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}

export default App