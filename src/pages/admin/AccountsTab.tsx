import { Search, UserRoundPlus, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Alert } from '../../components/Alert';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { formatDate } from '../../components/format';
import { Pill } from '../../components/Pill';
import { PageSkeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { promoteToSeller, watchAllUsers, type UserRecord } from '../../firestore/users';
import { ADMIN_EMAIL } from '../../rbac/roles';

type RoleFilter = 'all' | 'client' | 'seller';

export function AccountsTab() {
  const toast = useToast();
  const [users, setUsers] = useState<UserRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [target, setTarget] = useState<UserRecord | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(
    () =>
      watchAllUsers(setUsers, (error) => {
        console.error('Could not load users', error);
        setFailed(true);
      }),
    [],
  );

  if (failed) return <Alert tone="error">The account directory couldn't be loaded.</Alert>;
  if (!users) return <PageSkeleton />;

  // The directory covers client and seller accounts; the administrator is excluded.
  const accounts = users.filter((account) => account.email !== ADMIN_EMAIL && account.role !== 'admin');
  const needle = query.trim().toLowerCase();
  const rows = accounts
    .filter(
      (account) =>
        (roleFilter === 'all' || account.role === roleFilter) &&
        (!needle ||
          [account.email, account.uid, account.displayName, account.role].some((value) =>
            value.toLowerCase().includes(needle),
          )),
    )
    .sort((a, b) => a.email.localeCompare(b.email));

  async function confirmPromotion() {
    if (!target || busy) return;
    setBusy(true);
    try {
      await promoteToSeller(target.uid);
      toast(`${target.email} is now a seller`);
    } catch (error) {
      console.error(error);
      toast('Could not upgrade this account', 'error');
    } finally {
      setBusy(false);
      setTarget(null);
    }
  }

  return (
    <section>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="relative">
          <span className="sr-only">Search accounts</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            className="input pl-9"
            placeholder="Search by email, UID, name or role"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          aria-label="Filter by role"
          className="input sm:w-48"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
        >
          <option value="all">All roles</option>
          <option value="client">Clients</option>
          <option value="seller">Sellers</option>
        </select>
      </div>
      <p className="mb-3 text-sm text-muted">
        {rows.length} of {accounts.length} account{accounts.length === 1 ? '' : 's'}
      </p>

      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No matching accounts" description="Accounts appear after their first sign-in." />
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((account) => (
            <li key={account.uid} className="flex flex-wrap items-center gap-4 p-4">
              <Avatar name={account.displayName || account.email} src={account.photoURL} />
              <div className="min-w-48 flex-1">
                <p className="text-sm font-medium">{account.displayName || 'Unnamed account'}</p>
                <p className="text-xs break-all text-muted">{account.email}</p>
                <p className="font-mono text-[11px] break-all text-muted">{account.uid}</p>
              </div>
              {account.createdAt && <p className="text-xs text-muted">{formatDate(account.createdAt)}</p>}
              <Pill tone={account.role === 'seller' ? 'violet' : 'blue'}>{account.role}</Pill>
              <div className="w-36 text-right">
                {account.role === 'client' && (
                  <Button variant="secondary" size="sm" onClick={() => setTarget(account)}>
                    <UserRoundPlus className="size-3.5" aria-hidden /> Make seller
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={target !== null}
        title="Upgrade to seller?"
        message={`${target?.email ?? ''} will be able to publish products in the catalog.`}
        confirmLabel="Upgrade"
        busy={busy}
        onConfirm={() => void confirmPromotion()}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
