import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { auth } from '../firestore/firebase';
import { ensureUserDocument, watchUser, type UserRecord } from '../firestore/users';
import { effectiveRole, isAdminIdentity, type Role } from '../rbac/roles';
import { authErrorMessage } from './authErrors';

export type AuthStatus = 'loading' | 'signedOut' | 'ready' | 'error';

interface Session {
  status: AuthStatus;
  user: User | null;
  record: UserRecord | null;
}

interface AuthContextValue extends Session {
  role: Role | null;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading', user: null, record: null });
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stopWatching: (() => void) | undefined;
    // Guards against a slow profile load finishing after the account has changed.
    let generation = 0;

    const stopAuth = onAuthStateChanged(auth, (user) => {
      const current = ++generation;
      stopWatching?.();
      stopWatching = undefined;

      if (!user) {
        setSession({ status: 'signedOut', user: null, record: null });
        return;
      }

      setSession({ status: 'loading', user, record: null });

      const fail = (error: unknown) => {
        if (current !== generation) return;
        console.error('Could not load user profile', error);
        setSession({ status: 'error', user, record: null });
      };

      ensureUserDocument(user)
        .then(() => {
          if (current !== generation) return;
          // Live listener, so a role upgrade applies without signing in again.
          stopWatching = watchUser(
            user.uid,
            (record) => {
              if (current !== generation) return;
              setSession({ status: record ? 'ready' : 'error', user, record });
            },
            fail,
          );
        })
        .catch(fail);
    });

    return () => {
      generation++;
      stopWatching?.();
      stopAuth();
    };
  }, [attempt]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      setAuthError(authErrorMessage(error));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await firebaseSignOut(auth);
    } catch {
      setAuthError('Could not sign out. Please try again.');
    }
  }, []);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const clearError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(() => {
    const { status, user, record } = session;
    return {
      ...session,
      role: status === 'ready' && user ? effectiveRole(user, record?.role ?? null) : null,
      isAdmin: status === 'ready' && isAdminIdentity(user),
      signingIn,
      authError,
      signIn,
      signOut,
      retry,
      clearError,
    };
  }, [session, signingIn, authError, signIn, signOut, retry, clearError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
