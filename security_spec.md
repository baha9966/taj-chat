# Taj Chat Firestore Security Specification (Phase 0)

## 1. Data Invariants
- Every document in `/users/{userId}/private/settings` is strictly owned by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
- `userId`, `ownerId`, and `tajchatUserId` must match `^[a-zA-Z0-9_\-]+$` and stay within `1..128` characters.
- `ownerId` and `createdAt` are immutable after document creation.
- `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
- `mutedChatIds` is strictly bounded to `<= 100` items, with element type checking when non-empty.
- All other Firestore paths are denied by the top-level global catch-all rule (`match /{document=**} { allow read, write: if false; }`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: `request.auth == null` reading or writing `/users/u1/private/settings` -> `PERMISSION_DENIED`.
2. **Unverified email**: `request.auth.uid == "u1"` with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-user access**: `request.auth.uid == "u2"` attempting `get`/`create`/`update`/`delete` on `/users/u1/private/settings` -> `PERMISSION_DENIED`.
4. **Identity spoofing on create**: `ownerId: "u2"` while `request.auth.uid == "u1"` -> `PERMISSION_DENIED`.
5. **Shadow / ghost field injection**: Adding `isAdmin: true` or `role: "admin"` on create or update -> `PERMISSION_DENIED`.
6. **Immutable field mutation**: Modifying `ownerId` or `createdAt` during update -> `PERMISSION_DENIED`.
7. **Timestamp spoofing**: Supplying a client timestamp (`new Date(0)`) instead of `serverTimestamp()` (`request.time`) -> `PERMISSION_DENIED`.
8. **Invalid enum poisoning**: Setting `appIconVariant: "99"` or `preferredLang: "xx"` -> `PERMISSION_DENIED`.
9. **Oversized string / ID poisoning**: Passing a 2,000-character string for `userId` or `tajchatUserId` -> `PERMISSION_DENIED`.
10. **Unbounded array / Denial-of-Wallet**: Sending `mutedChatIds` with 101+ items -> `PERMISSION_DENIED`.
11. **Array type poisoning**: Sending `mutedChatIds: [12345]` (non-string item) -> `PERMISSION_DENIED`.
12. **Blanket collection listing**: Attempting `list` on `/users/u1/private` or `/users` -> `PERMISSION_DENIED`.
