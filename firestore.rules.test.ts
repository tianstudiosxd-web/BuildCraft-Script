/**
 * Security Rules Verification Suite (Dirty Dozen)
 * Run with @firebase/rules-unit-testing against the Firestore emulator.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Unauthenticated get', expectDenied: true },
  { id: 2, name: 'Cross-user read (u2 -> u1 project)', expectDenied: true },
  { id: 3, name: 'Unverified email create', expectDenied: true },
  { id: 4, name: 'Spoofed ownerId on create', expectDenied: true },
  { id: 5, name: 'Shadow field on create (isAdmin: true)', expectDenied: true },
  { id: 6, name: 'Shadow field on update (extra: "hack")', expectDenied: true },
  { id: 7, name: 'Invalid/oversized projectId', expectDenied: true },
  { id: 8, name: 'Oversized title (> 60 chars)', expectDenied: true },
  { id: 9, name: 'Mismatched blockCount != blocks.size()', expectDenied: true },
  { id: 10, name: 'Invalid scriptMode enum value', expectDenied: true },
  { id: 11, name: 'Client-forged createdAt timestamp', expectDenied: true },
  { id: 12, name: 'Mutating immutable ownerId or createdAt', expectDenied: true },
];
