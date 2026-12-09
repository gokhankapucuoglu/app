// Security test suite specification for Firestore rules verification
// Verifies the 12 Dirty Dozen payloads against the hardened ruleset.

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated Read/Write', path: '/users/u1/tasks/t1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified Email Write', path: '/users/u1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-Tenant PII Read', path: '/users/u1/private/account', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection', path: '/users/u1', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Identity Spoofing', path: '/users/u1/tasks/t1', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Immutable Field Mutation', path: '/users/u1/tasks/t1', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Timestamp Forgery', path: '/users/u1/tasks/t1', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID Poisoning', path: '/users/u1/classes/invalid$id!', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Resource Exhaustion String', path: '/users/u1/observations/obs1', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Orphaned Student Reference', path: '/users/u1/students/s1', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unbounded Array Injection', path: '/users/u1/workspaceConfig/default', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Type Poisoning on Update', path: '/users/u1/students/s1', expected: 'PERMISSION_DENIED' },
] as const;
