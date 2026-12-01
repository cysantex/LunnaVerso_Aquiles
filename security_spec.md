# Security Specification — Portal Literário (Firestore Rules)

## 1. Data Invariants

1. **Public Read vs. Draft Isolation**: Public readers (authenticated or unauthenticated) may read `/portalConfig/main`, visible `/sections/{sectionId}` (`visible == true`), and published `/chronicles/{chronicleId}` (`published == true`). Unpublished drafts (`published == false`) are strictly inaccessible to non-admin readers.
2. **Verified Admin Write Gate**: All mutations (`create`, `update`, `delete`) across `portalConfig`, `sections`, and `chronicles` require a signed-in user with `request.auth.token.email_verified == true` who is either the bootstrapped admin (`cy.santex@gmail.com`) or listed in `/admins/{email}`.
3. **PII Isolation (`/admins`)**: Admin email records contain PII and are never publicly readable. Only the bootstrapped admin can list, create, update, or delete `/admins` records; a verified user may only `get` their own exact document `/admins/$(request.auth.token.email)` to verify their co-admin status.
4. **Optional Creative Fields with Strict Boundaries**: Chronicles allow empty strings for `title`, `description`, `fictionalDate`, `illustrationUrl`, `illustrationDriveFileId`, `illustrationCaption`, `content`, and `sectionId` (nothing creative is mandatory), while strictly enforcing string types, exact allowlisted keys, and maximum byte/character lengths to prevent Denial-of-Wallet attacks.
5. **Relational & Temporal Integrity**:
   - `createdAt` and `authorUid` are immutable after creation.
   - `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
   - When `chronicle.sectionId != ''`, the referenced `/sections/$(sectionId)` document must exist.
   - Document IDs must match `^[a-zA-Z0-9_\-]+$` (or valid email format for `/admins/{adminEmail}`).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Chronicle Creation**: Anonymous client attempts to `create` `/chronicles/hack1`. Expected: `PERMISSION_DENIED`.
2. **Non-Admin Authenticated Write**: Signed-in reader (`reader@example.com`, verified) attempts to `create` or `update` `/chronicles/c1`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Spoofing**: User with `email: 'cy.santex@gmail.com'` and `email_verified: false` attempts to `create` `/sections/sec1`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Chronicle**: Admin attempts to `create` `/chronicles/c2` with extra ghost field `isOfficial: true`. Expected: `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: Admin attempts to `create` `/chronicles/c3` with `createdAt` set to a past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **Immutable Author Tampering**: Admin attempts to `update` `/chronicles/c1` changing `authorUid` or `createdAt`. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Admin attempts to `create` `/sections/invalid$id!with/spaces` or a 200-char ID. Expected: `PERMISSION_DENIED`.
8. **Value Poisoning (Oversized Content)**: Admin attempts to `create` `/chronicles/c4` with `title` > 180 chars or `content` > 50000 chars. Expected: `PERMISSION_DENIED`.
9. **Orphaned Section Reference**: Admin attempts to `create` `/chronicles/c5` with `sectionId: 'nonexistent-sec'` that does not exist in `/sections`. Expected: `PERMISSION_DENIED`.
10. **PII Leak Attempt on `/admins`**: Authenticated non-admin attempts `get` `/admins/other@example.com` or `list` `/admins`. Expected: `PERMISSION_DENIED`.
11. **Privilege Escalation**: Authenticated non-admin attempts to `create` `/admins/attacker@example.com` to grant themselves admin role. Expected: `PERMISSION_DENIED`.
12. **Draft Scraping via List Query**: Public reader attempts `list` `/chronicles` without filtering `published == true` (attempting to access a draft document). Expected: `PERMISSION_DENIED`.
