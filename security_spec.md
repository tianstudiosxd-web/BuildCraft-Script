# Security Specification — BedrockCraft Studio

## 1. Data Invariants
1. Every project lives exclusively under `/users/{userId}/projects/{projectId}` where `userId == request.auth.uid`.
2. Users must be authenticated via Google Sign-In with `request.auth.token.email_verified == true`.
3. `ownerId` and `createdAt` are immutable after creation and must match `request.auth.uid` and `request.time`.
4. `updatedAt` must always equal `request.time` on create and update.
5. `blocks` map size cannot exceed 4,096 entries, `palette` list size cannot exceed 128 items, and `blockCount` must exactly equal `blocks.size()`.
6. No extra ("shadow") fields are allowed on create or update; `hasOnly` and `affectedKeys().hasOnly(...)` strictly whitelist fields.
7. Path variables `userId` and `projectId` must match `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
8. No PII (`email`, `phone`, `address`) is stored in Firestore documents.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read/write to `/users/u1/projects/p1`.
2. Authenticated user `u2` reading `/users/u1/projects/p1`.
3. Unverified email (`email_verified: false`) creating a project.
4. Identity spoofing: user `u1` creating a project with `ownerId: "u2"`.
5. Shadow field injection on create (`{ ...valid, isAdmin: true }`).
6. Shadow field injection on update (`{ ...valid, extra: "hack" }`).
7. Oversized `projectId` (`"a".repeat(200)`) or invalid characters (`"bad/id$"`).
8. Oversized `title` (`"x".repeat(61)`).
9. Mismatched `blockCount` (`blockCount: 999` while `blocks` has 1 entry).
10. Invalid `scriptMode` (`scriptMode: "unsafe"`).
11. Timestamp forgery (`createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`).
12. Mutating immutable `ownerId` or `createdAt` during an update.
