const messages: Record<string, string> = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain':
    'This domain is not authorised. Add it under Firebase console → Authentication → Settings → Authorized domains.',
  'auth/operation-not-allowed':
    'Google sign-in is disabled. Enable it under Firebase console → Authentication → Sign-in method.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
  'auth/user-disabled': 'This account has been disabled.',
};

/** Returns null when the user simply closed the popup, which is not an error. */
export function authErrorMessage(error: unknown): string | null {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
  return messages[code] ?? 'Sign-in failed. Please try again.';
}
