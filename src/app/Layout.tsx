import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Alert } from '../components/Alert';
import { CartDrawer } from '../components/CartDrawer';
import { Navbar } from '../components/Navbar';

export function Layout() {
  const { pathname } = useLocation();
  const { authError, clearError } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {authError && (
          <Alert tone="error" className="mb-6" onDismiss={clearError}>
            {authError}
          </Alert>
        )}
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface px-4 py-6 text-center text-xs text-muted">
        Lumen Store is a demo / MVP. No real payments are processed.
      </footer>
      <CartDrawer />
    </div>
  );
}
