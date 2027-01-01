import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import { SiteSettingsProvider } from '@/contexts/SiteSettingsContext';
import PublicLayout from '@/layouts/PublicLayout';
import AdminLayout from '@/layouts/AdminLayout';
import HomePage from '@/pages/Home';
import ServicesPage from '@/pages/Services';
import ServiceDetailPage from '@/pages/ServiceDetail';
import ShopPage from '@/pages/Shop';
import ProductDetailPage from '@/pages/ProductDetail';
import TicketsPage from '@/pages/Tickets';
import TicketDetailPage from '@/pages/TicketDetail';
import CartPage from '@/pages/Cart';
import CheckoutPage from '@/pages/Checkout';
import SebpayReturnPage from '@/pages/SebpayReturn';
import ContactPage from '@/pages/Contact';
import AboutPage from '@/pages/About';
import FaqPage from '@/pages/Faq';
import LoginPage from '@/pages/Login';
import RegisterPage from '@/pages/Register';
import MyOrdersPage from '@/pages/MyOrders';
import UserDashboard from '@/pages/UserDashboard';
import AdminDashboard from '@/pages/admin/Dashboard';
import AdminServices from '@/pages/admin/Services';
import AdminServiceForm from '@/pages/admin/ServiceForm';
import AdminCategories from '@/pages/admin/Categories';
import AdminProducts from '@/pages/admin/Products';
import AdminProductForm from '@/pages/admin/ProductForm';
import AdminOrders from '@/pages/admin/Orders';
import AdminUsers from '@/pages/admin/Users';
import AdminTickets from '@/pages/admin/Tickets';
import AdminTicketOrders from '@/pages/admin/TicketOrders';
import AdminTicketForm from '@/pages/admin/TicketForm';
import AdminBanners from '@/pages/admin/Banners';
import AdminSettings from '@/pages/admin/Settings';
import AdminMessages from '@/pages/admin/Messages';
import AdminRoute from '@/components/AdminRoute';
import UserRoute from '@/components/UserRoute';

const ENV_SITE_OFFLINE = ['true', '1', 'yes', 'on'].includes(
  String(import.meta.env.VITE_SITE_OFFLINE || '').trim().toLowerCase()
);

export default function App() {
  const [offline, setOffline] = useState(ENV_SITE_OFFLINE);

  useEffect(() => {
    if (offline) {
      document.title = '';
      return;
    }
    const handleOffline = () => {
      document.title = '';
      setOffline(true);
    };
    window.addEventListener('oduc:site-offline', handleOffline);
    return () => window.removeEventListener('oduc:site-offline', handleOffline);
  }, [offline]);

  if (offline) {
    return null;
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SiteSettingsProvider>
            <CartProvider>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route index element={<HomePage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/service" element={<Navigate to="/services" replace />} />
                  <Route path="/services/:slug" element={<ServiceDetailPage />} />
                  <Route path="/boutique" element={<ShopPage />} />
                  <Route path="/produits" element={<Navigate to="/boutique" replace />} />
                  <Route path="/shop" element={<Navigate to="/boutique" replace />} />
                  <Route path="/boutique/:slug" element={<ProductDetailPage />} />
                  <Route path="/billetterie" element={<TicketsPage />} />
                  <Route path="/billetterie/:id" element={<TicketDetailPage />} />
                  <Route path="/billets" element={<Navigate to="/billetterie" replace />} />
                  <Route path="/tickets" element={<Navigate to="/billetterie" replace />} />
                <Route path="/panier" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/paiement/sebpay/retour" element={<SebpayReturnPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/a-propos" element={<AboutPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/connexion" element={<LoginPage />} />
                <Route path="/inscription" element={<RegisterPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <UserRoute>
                      <UserDashboard />
                    </UserRoute>
                  }
                />
                <Route
                  path="/mes-ordres"
                  element={
                    <UserRoute>
                      <MyOrdersPage />
                    </UserRoute>
                  }
                />
                <Route
                  path="/mes-commandes"
                  element={
                    <UserRoute>
                      <MyOrdersPage />
                    </UserRoute>
                  }
                />
              </Route>

              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="tickets" element={<AdminTickets />} />
                <Route path="ticket-orders" element={<AdminTicketOrders />} />
                <Route path="tickets/new" element={<AdminTicketForm />} />
                <Route path="tickets/:id/edit" element={<AdminTicketForm />} />
                <Route path="banners" element={<AdminBanners />} />
                <Route path="services" element={<AdminServices />} />
                <Route path="services/new" element={<AdminServiceForm />} />
                <Route path="services/:id/edit" element={<AdminServiceForm />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="products/new" element={<AdminProductForm />} />
                <Route path="products/:id/edit" element={<AdminProductForm />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="messages" element={<AdminMessages />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
          </SiteSettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}