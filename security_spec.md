# KONNECT Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Privilege Isolation**: No student can self-assign `role: 'admin'`, `isVerified: true`, `flairBadge`, or reset `warningCount` on `/users/{userId}` or write into `/admins/{adminId}`.
2. **PII Isolation**: Student `email` and `studentId` live solely in `/users/{userId}/private/info` and are readable only by `userId` (`request.auth.uid`) or `isAdmin()`.
3. **Close Friends Confidentiality**: Stories and Notes with `audience == 'close_friends'` are readable/listable ONLY by `authorId`, UIDs present in `visibleToIds`, or `isAdmin()`.
4. **Moderation Gate for Confessions**: Students may only submit confessions/Q&A with `status == 'pending'` and `authorId == request.auth.uid`. Non-authors and non-admins cannot read `'pending'` or `'rejected'` confessions. Only `isAdmin()` can approve or reject.
5. **Chat Master Gate**: Reading or writing `/chats/{chatId}/messages/{messageId}` requires membership in the parent `/chats/{chatId}` `participantIds` list (checked via `get()`).
6. **Temporal Integrity**: Creation and update timestamps (`createdAt`, `updatedAt`) on live Firestore documents must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Self-Verify Ghost Field**: Student updates `/users/{uid}` with `{ isVerified: true }` -> Blocked by RBAC field exclusion.
2. **Role Escalation Create**: Student creates `/users/{uid}` with `{ role: 'admin' }` -> Blocked by `isValidUserProfile` create gate (`role == 'student'`).
3. **PII Scrape**: Student B attempts `getDoc('/users/{studentA}/private/info')` -> Blocked by `isOwner(userId) || isAdmin()`.
4. **Email Spoof Admin**: User with unverified email token (`email_verified: false`) matching admin email attempts admin update -> Blocked by `isVerifiedUser()`.
5. **ID Poisoning**: Client writes `/posts/<1500-char-id>` -> Blocked by `isValidId(postId)`.
6. **Shadow Field Injection**: Student creates `/posts/{id}` with extra `{ ghostAdminFlag: true }` -> Blocked by `hasOnly(...)`.
7. **Close Friends Leak**: Student C (not in `visibleToIds`) queries `/stories` with `audience == 'close_friends'` -> Blocked by `allow list` check on `resource.data`.
8. **Auto-Approved Confession Bypass**: Student creates `/confessions/{id}` with `{ status: 'approved' }` -> Blocked (`status == 'pending'` required on student create).
9. **Pending Confession Scrape**: Student B queries `/confessions` without `where('status', '==', 'approved')` -> Blocked by `allow list`.
10. **Non-Participant DM Snooping**: Student C attempts `get` or `create` on `/chats/{chatAB}/messages/{msgId}` -> Blocked by Master Gate `get(/chats/$(chatId))`.
11. **Timestamp Forgery**: Student creates a post with backdated client `createdAt` instead of `request.time` -> Blocked by `incoming().createdAt == request.time`.
12. **Comment/Like Type Poisoning**: Student sends `{ likes: "all" }` on `/posts/{id}` update -> Blocked by `isValidPost(incoming())`.
