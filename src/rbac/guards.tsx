import { Lock, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Button, buttonClasses } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PageSkeleton } from '../components/Skeleton';
import { SignInButton } from '../components/SignInButton';
import type { Role } from './roles';

/**
 * Route guards are a UX layer only. firestore.rules is what actually protects
 * the data, because anyone can modify client-side JavaScript.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, retry, signOut } = useAuth();

  if (status === 'loading') return <PageSkeleton />;

  if (status === 'signedOut') {
    return (
      <EmptyState
        icon={Lock}
        title="Sign in to continue"
        description="This page is only available to signed-in accounts."
        action={<SignInButton />}
      />
    );
  }

  if (status === 'error') {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="We couldn't load your profile"
        description="Check your connection and that firestore.rules has been deployed."
        action={
          <div className="flex gap-2">
            <Button onClick={retry}>Try again</Button>
            <Button variant="secondary" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        }
      />
    );
  }

  return children;
}

function Forbidden() {
  return (
    <EmptyState
      icon={ShieldAlert}
      title="403 — Access denied"
      description="Your account doesn't have permission to view this page."
      action={
        <Link to="/" className={buttonClasses('primary')}>
          Back to catalog
        </Link>
      }
    />
  );
}

function RoleGate({ allow, children }: { allow: readonly Role[]; children: ReactNode }) {
  const { role } = useAuth();
  return role && allow.includes(role) ? children : <Forbidden />;
}

export function RequireRole({ allow, children }: { allow: readonly Role[]; children: ReactNode }) {
  return (
    <RequireAuth>
      <RoleGate allow={allow}>{children}</RoleGate>
    </RequireAuth>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  // Checks the verified email itself, not the role stored in Firestore.
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Forbidden />;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AdminGate>{children}</AdminGate>
    </RequireAuth>
  );
}
