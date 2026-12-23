# Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A `/users/{userId}` document may only be read (`get`), created, or updated by the authenticated user whose `request.auth.uid == userId`. Listing `/users` is globally forbidden.
2. **Master Gate**: A `/users/{userId}/datasets/{datasetId}` document can only exist or be accessed when the parent `/users/{userId}` document exists and `request.auth.uid == userId`.
3. **Identity & Immutability**: `uid` on `UserProfile` and `ownerId` on `UserDataset` must equal `request.auth.uid` on creation and can never change on update. `createdAt` must equal `request.time` on creation and can never change on update.
4. **Verified Writes & Strict Schema**: Every write requires `request.auth.token.email_verified == true`, valid ID format (`^[a-zA-Z0-9_\-]+$`, max 128 chars), strict key allowlists (`hasAll` + `hasOnly`), type checks, and explicit size bounds on every string.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `get /users/userA` with `auth == null`.
2. **Cross-User PII Read**: `get /users/userA` authenticated as `userB`.
3. **User Enumeration**: `list /users` authenticated as `userA`.
4. **Shadow Field Injection on Profile Create**: `create /users/userA` including extra field `isAdmin: true`.
5. **Unverified Email Write**: `create /users/userA` with `email_verified: false`.
6. **Client-Forged Timestamp**: `create /users/userA` with `createdAt` not equal to `request.time`.
7. **Immutable Field Tampering**: `update /users/userA` modifying `createdAt` or `uid`.
8. **Invalid Provider Enum**: `create /users/userA` with `providerId: "password"`.
9. **ID Poisoning**: `create /users/userA/datasets/<200-char-invalid-id>` with special characters or length > 128.
10. **Orphaned Subcollection Write**: `create /users/userA/datasets/ds1` when `/users/userA` does not exist.
11. **Owner Spoofing in Subcollection**: `create /users/userA/datasets/ds1` with `ownerId: "userB"`.
12. **Denial-of-Wallet Oversized Payload**: `create /users/userA/datasets/ds1` with `csvContent.size() > 250000` or negative `rowCount`.
