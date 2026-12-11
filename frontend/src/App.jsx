import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import PublicLayout from '@/layouts/PublicLayout';
import AdminLayout from '@/layouts/AdminLayout';
import HomePage from '@/pages/Home';
import ServicesPage from '@/pages/Services';
import ServiceDetailPage from '@/pages/ServiceDetail';
import ShopPage from '@/pages/Shop';
import ProductDetailPage from '@/pages/ProductDetail';
import CartPage from '@/pages/Cart';
import CheckoutPage from '@/pages/Checkout';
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
import AdminTicketForm from '@/pages/admin/TicketForm';
import AdminBanners from '@/pages/admin/Banners';
import AdminSettings from '@/pages/admin/Settings';
import AdminRoute from '@/components/AdminRoute';
import UserRoute from '@/components/UserRoute';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<HomePage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/services/:slug" element={<ServiceDetailPage />} />
                <Route path="/boutique" element={<ShopPage />} />
                <Route path="/boutique/:slug" element={<ProductDetailPage />} />
                <Route path="/panier" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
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
                <Route path="users" element={<AdminUsers />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}