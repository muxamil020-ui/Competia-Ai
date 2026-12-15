# Competia AI Firestore Security Specification

## 1. Data Invariants
1. A non-admin `UserAccount` cannot self-assign `role: "admin"` (`role` is strictly allowlisted to `["candidate", "employer"]`), and self-registered `employer` accounts are forced to `status: "Pending Review"` until an admin grants login access; admin privileges require `/admins/{uid}` or verified bootstrap admin email (`muxamil020@gmail.com` with `email_verified == true`), and only admins may modify `role` or `status`.
2. PII (`email`, `phone`) is strictly isolated into `/users/{userId}/private/{docId}` and is never exposed in `/passports`, `/jobs`, or public user docs; reads require `isOwner(userId) || isAdmin()`.
3. All `CandidateWorkspace`, `CompanyProfile`, `PassportCredential`, `JobVacancy`, `BillingRecord`, and `JobApplication` creates enforce `ownerId == request.auth.uid`, immutable `ownerId` and `createdAt == existing().createdAt`, and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`). Publishing or updating `/jobs` requires an `Active` employer status or `isAdmin()`.
4. `JobApplication` reads and updates are strictly partitioned: Candidates access their own `ownerId == request.auth.uid` applications and may update assessment artifacts while status is non-terminal; Employers access only applications where `employerOwnerId == request.auth.uid` and may update hiring decisions (`Under HR Review`, `Shortlisted`, `Interview Scheduled`, `Hired`, `Rejected`, `Closed`). Terminal `status: 'Closed'` locks non-admin updates.
5. `NotificationRecord` documents are strictly readable only by `recipientId == request.auth.uid` or `isAdmin()`, and `senderId` is pinned to `request.auth.uid` on create.
6. All `list` queries on private collections (`applications`, `candidates`, `companies`, `users`, `users/private`, `notifications`, `billingRecords`, `admins`) explicitly evaluate `resource.data` against `request.auth.uid` or `isAdmin()`, `jobs` requires `status == 'Open'`, `ownerId == request.auth.uid`, or `isAdmin()`, and admin audit/rule queues (`assessmentRules`, `escalatedCases`) require `isAdmin()`, so unauthorized scraping fails even if client filters are bypassed.

## 2. "Dirty Dozen" Adversarial Test Payloads
1. **Self-Admin Registration & Self-Approval**: `create /users/attacker` with `role: "admin"` or `role: "employer", status: "Active"` -> DENIED.
2. **Ghost Field Shadow Update**: `update /candidates/uid1` adding `isSuperAdmin: true` -> DENIED (`affectedKeys().hasOnly(...)` + strict key schema).
3. **Owner Spoofing**: `create /jobs/j1` with `ownerId: "victimUid"` -> DENIED (`ownerId == request.auth.uid`).
4. **PII Cross-User Read**: `get /users/victim/private/contact` as `attackerUid` -> DENIED.
5. **Email Spoofing Without Verification**: Auth token with `email: "muxamil020@gmail.com"` and `email_verified: false` -> DENIED (`email_verified == true` mandated for `isAdmin()`).
6. **ID Poisoning (>128 chars)**: `set /jobs/<200-char-id>` -> DENIED (`isValidId()` rejects >128 chars or invalid chars).
7. **Timestamp Forgery**: `create /jobs/j2` with backdated `createdAt` -> DENIED (`createdAt == request.time`).
8. **Immutable Field Overwrite**: `update /jobs/j1` changing `ownerId` or `createdAt` -> DENIED.
9. **Terminal Status Bypass**: Non-admin updating an `application` where existing `status == 'Closed'` -> DENIED.
10. **Denial-of-Wallet Oversized String**: `create /applications/a1` with 25KB `evaluationSummary` -> DENIED (`<= 2000`).
11. **Unbounded Array Injection**: `update /candidates/uid1` with 100 items in `skills` -> DENIED (`size() <= 40`).
12. **Blanket List Scraping**: `list /applications` by non-admin without ownership or employer job ownership match -> DENIED.
