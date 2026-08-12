import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';

import AdminQueriesPage from './pages/admin/AdminQueriesPage';
import ShopPage from './pages/ShopPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import MyOrdersPage from './pages/MyOrdersPage';
import ProfilePage from './pages/ProfilePage';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminCMSPage from './pages/admin/AdminCMSPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';


/** Layout wrapper that renders Sidebar + page content */
function DashboardLayout() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');
  return (
    <div className={`layout ${isAdminPath ? 'admin-theme' : ''}`}>
      <Sidebar />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#1e293b',
                color: '#f1f5f9',
                border: '1px solid #334155',
                fontSize: '0.875rem',
              },
              success: { iconTheme: { primary: '#10b981', secondary: '#1e293b' } },
              error:   { iconTheme: { primary: '#ef4444', secondary: '#1e293b' } },
            }}
          />

          <Routes>


            {/* Protected user routes */}
            <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route path="/shop"     element={<ShopPage />} />
              <Route path="/cart"     element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders"   element={<MyOrdersPage />} />
              <Route path="/profile"  element={<ProfilePage />} />
            </Route>

            {/* Protected admin routes */}
            <Route element={<ProtectedRoute requireAdmin><DashboardLayout /></ProtectedRoute>}>
              <Route path="/admin"          element={<AdminOverviewPage />} />
              
              <Route path="/admin/products"     element={<AdminProductsPage />} />
              <Route path="/admin/products/new" element={<AdminProductsPage />} />
              <Route path="/admin/products/:id" element={<AdminProductsPage />} />
              
              <Route path="/admin/orders"     element={<AdminOrdersPage />} />
              <Route path="/admin/orders/:id" element={<AdminOrdersPage />} />
              
              <Route path="/admin/customers" element={<AdminCustomersPage />} />
              <Route path="/admin/payments"  element={<AdminPaymentsPage />} />
              <Route path="/admin/inventory" element={<AdminInventoryPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/queries"   element={<AdminQueriesPage />} />
              <Route path="/admin/settings"  element={<AdminSettingsPage />} />
              <Route path="/admin/cms"       element={<AdminCMSPage />} />
            </Route>

            {/* Catch-all → admin dashboard */}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

