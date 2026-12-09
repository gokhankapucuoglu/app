# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to the verified user whose `request.auth.uid == userId`.
2. PII (`email`, `photoURL`) is isolated in `/users/{userId}/private/{docId}` (`docId == 'account'`) and never exposed to any other user or list query.
3. All subcollection documents (`/classes`, `/curriculum`, `/students`, `/observations`, `/timetable`, `/tasks`, `/workspaceConfig`) require the parent `/users/{userId}` document to exist (`exists(...)`) and validate `ownerId == request.auth.uid`.
4. `curriculum`, `students`, `observations`, and `timetable` items referencing a `classId` must reference an existing class under `/users/{userId}/classes/{classId}` on create (except when batch-seeded in the same atomic transaction/batch? Note: `existsAfter` supports atomic batches!). Using `existsAfter` allows atomic batch creation of class + students/curriculum in a single `writeBatch` while still forbidding orphaned references!
5. All `createdAt` fields must equal `request.time` on creation and remain immutable on update. All `updatedAt` fields must equal `request.time` on create and update.
6. All string fields enforce `.size()` bounds matching `firebase-blueprint.json`, and all path/reference IDs match `^[a-zA-Z0-9_\-]+$` with max length 128.
7. All `allow list` rules explicitly evaluate `resource.data.ownerId == request.auth.uid` and `isOwner(userId)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Read/Write**: `request.auth == null` attempting to read `/users/u1/tasks/t1`. Must fail (`PERMISSION_DENIED`).
2. **Unverified Email Write**: `request.auth.uid == 'u1'` with `email_verified: false` creating `/users/u1`. Must fail.
3. **Cross-Tenant Access**: Authenticated `u2` reading `/users/u1/private/account` or listing `/users/u1/students`. Must fail.
4. **Shadow Field Injection (UserProfile)**: `u1` creating `/users/u1` with `{ ..., role: 'admin', isAdmin: true }`. Must fail via `hasOnly`.
5. **Identity Spoofing**: `u1` creating `/users/u1/tasks/t1` with `ownerId: 'u2'`. Must fail.
6. **Immutable Field Mutation**: `u1` updating `/users/u1/tasks/t1` attempting to change `ownerId` or `createdAt`. Must fail.
7. **Timestamp Forgery**: `u1` creating `/users/u1/tasks/t1` with a client-supplied past timestamp instead of `request.time`. Must fail.
8. **ID Poisoning**: `u1` creating `/users/u1/classes/invalid$id!` or a 300-char ID. Must fail via `isValidId()`.
9. **Resource Exhaustion (1MB String)**: `u1` writing a 50,000-character string into `TaskItem.title` or `ObservationNote.text`. Must fail via `.size()` bounds.
10. **Orphaned Sub-Resource**: `u1` creating `/users/u1/students/s1` with a non-existent `classId: 'missing-class'`. Must fail via `existsAfter`.
11. **Unbounded Array Injection**: `u1` updating `/users/u1/workspaceConfig/default` with 50 bell periods (`bellSchedule.size() > 16`) or 100 duty checklist items. Must fail.
12. **Type Poisoning on Update**: `u1` updating `/users/u1/students/s1` with `{ plusCount: "999", updatedAt: request.time }`. Must fail because `isValidStudent` runs on update.
