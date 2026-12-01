# Security Specification — Portal Literário (Firestore Rules)

## 1. Data Invariants

1. **Public Read vs. Draft Isolation**: Public readers (authenticated or unauthenticated) may read `/portalConfig/main`, visible `/sections/{sectionId}` (`visible == true`), and published `/chronicles/{chronicleId}` (`published == true`). Unpublished drafts (`published == false`) are strictly inaccessible to non-admin readers.
2. **Hardened Admin Write Gate (Bootstrapped Owner + UID-Bound Email/Password Co-Admins)**:
   - The bootstrapped owner (`cy.santex@gmail.com`) must satisfy `request.auth.token.email_verified == true`.
   - Invited authors authenticate with Firebase Auth Email/Password (no Google account required) and are authorized strictly by their unforgeable Firebase Auth UID at `/admins/$(request.auth.uid)`. Passwords are NEVER stored in Firestore; Firebase Auth handles all credential hashing and verification.
3. **PII Isolation & Tiered State Transition (`/admins/{adminUid}`)**:
   - Admin records contain email PII and are never publicly readable.
   - Only the bootstrapped owner can `list`, `create`, `delete`, or perform administrative updates on `/admins/{adminUid}`.
   - An authorized co-admin may only `get` their own `/admins/$(request.auth.uid)` document and perform one tightly constrained Tier-2 update: flipping `mustChangePassword` from `true` to `false` (alongside `updatedAt == request.time`) upon setting their private password.
4. **Optional Creative Fields with Strict Boundaries**: Chronicles allow empty strings for `title`, `description`, `fictionalDate`, `illustrationUrl`, `illustrationDriveFileId`, `illustrationCaption`, `content`, and `sectionId` while strictly enforcing string types, exact allowlisted keys, and maximum byte/character lengths.
5. **Relational & Temporal Integrity**:
   - `createdAt`, `authorUid`, `uid`, `email`, and `addedByUid` are immutable after creation.
   - `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
   - When `chronicle.sectionId != ''`, the referenced `/sections/$(sectionId)` document must exist.
   - All document IDs must match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Chronicle Creation**: Anonymous client attempts to `create` `/chronicles/hack1`. Expected: `PERMISSION_DENIED`.
2. **Non-Admin Authenticated Write**: Signed-in non-admin user (`uid: 'reader-1'`) attempts to `create` or `update` `/chronicles/c1`. Expected: `PERMISSION_DENIED`.
3. **Unverified Owner Email Spoofing**: User with `email: 'cy.santex@gmail.com'` and `email_verified: false` attempts to `create` `/sections/sec1`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Chronicle**: Admin attempts to `create` `/chronicles/c2` with extra ghost field `ghostPrivilegeFlag: true`. Expected: `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: Admin attempts to `create` `/chronicles/c3` with `createdAt` set to a past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **Immutable Author Tampering**: Admin attempts to `update` `/chronicles/c1` changing `authorUid` or `createdAt`. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Admin attempts to `create` `/sections/bad$id!with*symbols`. Expected: `PERMISSION_DENIED`.
8. **Value Poisoning (Oversized Content)**: Admin attempts to `create` `/chronicles/c4` with `title` > 180 chars or `content` > 50000 chars. Expected: `PERMISSION_DENIED`.
9. **Orphaned Section Reference**: Admin attempts to `create` `/chronicles/c5` with `sectionId: 'nonexistent-sec'`. Expected: `PERMISSION_DENIED`.
10. **PII Leak Attempt on `/admins`**: Authenticated non-admin attempts `get` `/admins/other-uid` or `list` `/admins`. Expected: `PERMISSION_DENIED`.
11. **Self-Assigned Privilege Escalation & Co-Admin Tampering**: Non-admin attempts `create` `/admins/attacker-uid`, OR co-admin attempts to modify `email`/`label` on `/admins/{uid}` or flip `mustChangePassword` back to `true`. Expected: `PERMISSION_DENIED`.
12. **Draft Scraping via List Query**: Public reader attempts `get`/`list` unpublished `/chronicles` (`published == false`). Expected: `PERMISSION_DENIED`.
