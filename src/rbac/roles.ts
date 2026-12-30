/**
 * The only account that may ever hold admin rights.
 * firestore.rules hard-codes the same address: change both together.
 */
export const ADMIN_EMAIL = 'mrsahargames0@gmail.com';

export const ROLES = ['client', 'seller', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export interface Identity {
  email: string | null;
  emailVerified: boolean;
}

export function isAdminIdentity(identity: Identity | null | undefined): boolean {
  return identity?.email === ADMIN_EMAIL && identity.emailVerified === true;
}

/** Admin comes from the verified email alone, never from the stored role. */
export function effectiveRole(identity: Identity, storedRole: Role | null): Role {
  if (isAdminIdentity(identity)) return 'admin';
  return storedRole === 'seller' ? 'seller' : 'client';
}

export function canSell(role: Role | null): boolean {
  return role === 'seller' || role === 'admin';
}
