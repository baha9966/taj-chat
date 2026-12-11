// Phase 0 Security Test Runner Specification for /users/{userId}/private/settings
// Documents adversarial "Dirty Dozen" assertions enforced by firestore.rules.

export interface DirtyDozenCase {
  name: string;
  uid: string | null;
  emailVerified: boolean;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    name: '1. Unauthenticated read denied',
    uid: null,
    emailVerified: false,
    path: '/users/user_1/private/settings',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email denied',
    uid: 'user_1',
    emailVerified: false,
    path: '/users/user_1/private/settings',
    operation: 'create',
    payload: { ownerId: 'user_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-user read denied',
    uid: 'user_2',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Owner spoofing denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'create',
    payload: { ownerId: 'user_2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow field isAdmin denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'create',
    payload: { ownerId: 'user_1', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Immutable createdAt update denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'update',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Client-forged updatedAt timestamp denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'update',
    payload: { updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Invalid appIconVariant enum denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'update',
    payload: { appIconVariant: '99' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Oversized path/field ID denied',
    uid: 'user_1',
    emailVerified: true,
    path: `/users/${'a'.repeat(256)}/private/settings`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Unbounded mutedChatIds (>100) denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'update',
    payload: { mutedChatIds: Array.from({ length: 101 }, (_, i) => `c${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Non-string mutedChatIds element denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private/settings',
    operation: 'update',
    payload: { mutedChatIds: [12345] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Collection list scraping denied',
    uid: 'user_1',
    emailVerified: true,
    path: '/users/user_1/private',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
