import { LogIn } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { Button } from './Button';

export function SignInButton({ compact = false }: { compact?: boolean }) {
  const { signIn, signingIn } = useAuth();
  return (
    <Button size={compact ? 'sm' : 'md'} loading={signingIn} onClick={() => void signIn()}>
      {!signingIn && <LogIn className="size-4" aria-hidden />}
      {compact ? 'Sign in' : 'Continue with Google'}
    </Button>
  );
}
