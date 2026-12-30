import { BrowserRouter, Route, Routes } from 'react-router';
import { CatalogProvider } from '../api/CatalogProvider';
import { AuthProvider } from '../auth/AuthProvider';
import { ToastProvider } from '../components/Toast';
import { AdminPage } from '../pages/admin/AdminPage';
import { CatalogPage } from '../pages/CatalogPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OrdersPage } from '../pages/OrdersPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SellerProductsPage } from '../pages/SellerProductsPage';
import { RequireAdmin, RequireAuth, RequireRole } from '../rbac/guards';
import { CartProvider } from './cart/CartProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { Layout } from './Layout';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <CatalogProvider>
            <CartProvider>
              <ToastProvider>
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<CatalogPage />} />
                    <Route
                      path="orders"
                      element={
                        <RequireAuth>
                          <OrdersPage />
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="profile"
                      element={
                        <RequireAuth>
                          <ProfilePage />
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="seller/products"
                      element={
                        <RequireRole allow={['seller', 'admin']}>
                          <SellerProductsPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="admin"
                      element={
                        <RequireAdmin>
                          <AdminPage />
                        </RequireAdmin>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </ToastProvider>
            </CartProvider>
          </CatalogProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
