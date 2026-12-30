import { LayoutGrid, Package, Shield, ShoppingBag, Store } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { useCart } from '../app/cart/CartProvider';
import { useAuth } from '../auth/AuthProvider';
import { canSell } from '../rbac/roles';
import { Avatar } from './Avatar';
import { SignInButton } from './SignInButton';
import { Skeleton } from './Skeleton';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
    isActive ? 'bg-blue-50 text-accent' : 'text-muted hover:bg-soft hover:text-ink'
  }`;

export function Navbar() {
  const { status, user, role, isAdmin } = useAuth();
  const { count, open } = useCart();

  const links = [
    { to: '/', label: 'Catalog', icon: LayoutGrid, show: true },
    { to: '/orders', label: 'Orders', icon: Package, show: status === 'ready' },
    { to: '/seller/products', label: 'Seller', icon: Store, show: canSell(role) },
    { to: '/admin', label: 'Admin', icon: Shield, show: isAdmin },
  ].filter((link) => link.show);

  const nav = links.map(({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} end={to === '/'} className={linkClass}>
      <Icon className="size-4" aria-hidden />
      {label}
    </NavLink>
  ));

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-7 items-center justify-center rounded-lg bg-solid">
            <span className="size-2.5 rounded-full bg-white" />
          </span>
          Lumen Store
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {nav}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={open}
            aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}
            className="relative rounded-lg p-2 text-ink hover:bg-soft"
          >
            <ShoppingBag className="size-5" aria-hidden />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                {count}
              </span>
            )}
          </button>

          {status === 'loading' && <Skeleton className="size-9 rounded-full" />}
          {status === 'signedOut' && <SignInButton compact />}
          {(status === 'ready' || status === 'error') && user && (
            <Link to="/profile" aria-label="Your account" className="rounded-full">
              <Avatar name={user.displayName ?? user.email ?? ''} src={user.photoURL ?? ''} />
            </Link>
          )}
        </div>
      </div>

      {links.length > 1 && (
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto border-t border-line px-3 py-1.5 md:hidden">
          {nav}
        </nav>
      )}
    </header>
  );
}
