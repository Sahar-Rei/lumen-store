import { ChevronRight, LayoutGrid, LogOut, Package, Shield, Store } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { formatDate } from '../components/format';
import { PageHeader } from '../components/PageHeader';
import { Pill, type PillTone } from '../components/Pill';
import { canSell, type Role } from '../rbac/roles';

const roleTones: Record<Role, PillTone> = { client: 'blue', seller: 'violet', admin: 'amber' };

export function ProfilePage() {
  const { user, record, role, isAdmin, signOut } = useAuth();
  if (!user || !record || !role) return null;

  const shortcuts = [
    { to: '/', label: 'Browse catalog', text: 'Find something new', icon: LayoutGrid, show: true },
    { to: '/orders', label: 'Orders', text: 'Checkout and receipts', icon: Package, show: true },
    { to: '/seller/products', label: 'Seller workspace', text: 'Manage your listings', icon: Store, show: canSell(role) },
    { to: '/admin', label: 'Admin console', text: 'Catalog and accounts', icon: Shield, show: isAdmin },
  ].filter((item) => item.show);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Account" />

      <section className="card flex flex-wrap items-center gap-4 p-6">
        <Avatar name={record.displayName || record.email} src={record.photoURL} className="size-16 text-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{record.displayName || 'Unnamed account'}</h2>
            <Pill tone={roleTones[role]}>{role}</Pill>
          </div>
          <p className="truncate text-sm text-muted">{record.email}</p>
          {record.createdAt && <p className="mt-1 text-xs text-muted">Joined {formatDate(record.createdAt)}</p>}
          <p className="mt-1 font-mono text-xs break-all text-muted">UID {user.uid}</p>
        </div>
      </section>

      <nav aria-label="Shortcuts" className="mt-6 grid gap-3 sm:grid-cols-2">
        {shortcuts.map(({ to, label, text, icon: Icon }) => (
          <Link key={to} to={to} className="card flex items-center gap-3 p-4 transition-shadow hover:shadow-sm">
            <span className="flex size-10 items-center justify-center rounded-lg bg-soft">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted">{text}</span>
            </span>
            <ChevronRight className="size-4 text-muted" aria-hidden />
          </Link>
        ))}
      </nav>

      <Button variant="secondary" className="mt-6" onClick={() => void signOut()}>
        <LogOut className="size-4" aria-hidden /> Sign out
      </Button>
    </div>
  );
}
