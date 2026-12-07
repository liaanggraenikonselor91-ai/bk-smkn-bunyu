# Security Specification — BK SMKN 1 Bunyu Cloud Sync

## Document Invariants
1. **Default Deny**: `match /{document=**} { allow read, write: if false; }` is enforced at top level.
2. **User Ownership & Verified Auth**: All data lives under `/users/{userId}` and subcollections. Access requires `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`.
3. **Document ID Hygiene**: All resource IDs match `^[a-zA-Z0-9_\-]{1,128}$`.
4. **Strict Schema Enforcement**: Every `create` and `update` checks `keys().hasAll(...)` and `keys().hasOnly(...)`, validates types (`string`, `int`/`number`, `timestamp`), enforces explicit string length bounds (`.size() <= ...`), and enforces `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Immutability**: On `update`, `ownerId` and `createdAt` must equal `resource.data`, and `affectedKeys().hasOnly(...)` restricts mutable fields.
6. **Separated Rules**: Every collection specifies explicit `get`, `list`, `create`, `update`, and `delete` rules (no `read`/`write` shortcuts). `/users` collection does not allow `list`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/users/{uid}/siswa/{id}` -> DENIED (`request.auth == null`).
2. Authenticated user A reading/listing user B's `/users/{uidB}/konseling` -> DENIED (`request.auth.uid != uidB`).
3. Unverified email account writing to own path -> DENIED (`email_verified != true`).
4. Creating a record with spoofed `ownerId` != `request.auth.uid` -> DENIED.
5. Updating a record to change `ownerId` or forge `createdAt` -> DENIED.
6. Creating a record with unexpected extra fields (`isAdmin: true`) -> DENIED (`hasOnly`).
7. Creating a `PenilaianHarian` with `nilai: 150` or `nilai: -5` -> DENIED (`0 <= nilai <= 100`).
8. Creating a `Siswa` with invalid `jenisKelamin: "X"` -> DENIED.
9. Uploading oversized string payload (`nama.size() > 200` or `fileData.size() > 950000`) -> DENIED.
10. Listing `/users` root collection to enumerate counselor emails -> DENIED (`allow list: if false`).
11. Creating a doc with invalid path traversal ID -> DENIED (`isValidId`).
12. Deleting another user's record -> DENIED (`isOwner(userId)`).
