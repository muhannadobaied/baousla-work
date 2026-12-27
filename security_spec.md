# BOUSLA Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write access (`allow read, write: if false`).
2. **Identity Integrity**: Every document created by a user must carry `ownerId == request.auth.uid` (or `uid == request.auth.uid` / `actorId == request.auth.uid`), and those identity fields are immutable on update.
3. **Zero Self-Assigned Privilege**: On `/users/{userId}` creation, only the verified bootstrapped admin email (`muhannadobaied@gmail.com`) may hold `role == 'super_admin'`. All other accounts must register as `role == 'member'` and cannot alter their own `role`, `department`, or `active` fields.
4. **Human Approval Gate (Golden Rule)**: Only `super_admin`, `professor`, or `quality_lead` may transition `portalItems`, `templateSubmissions`, or `pressReleases` into `approved` or `changes_requested` states.
5. **PII Isolation**: User profiles containing `email` are readable only by the profile owner or privileged reviewers (`super_admin` / `professor` / `quality_lead`). Resumes (`phone`) are strictly owner-only or admin-only.
6. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps must match `request.time`.
7. **Strict Keys & Volumetric Bounds**: All creates require `hasAll` + `hasOnly`; all updates call `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.

## 2. The Dirty Dozen Malicious Payloads
1. **Privilege Escalation on Create**: `{ uid: attacker, email: "x@y.com", role: "super_admin" }` -> DENIED
2. **Role Self-Update**: Updating own `/users/{uid}` with `{ role: "professor" }` -> DENIED
3. **Email Spoofing**: Matching admin email with `email_verified: false` -> DENIED
4. **Shadow / Ghost Field**: Adding `isVerified: true` to a `portalItems` create -> DENIED
5. **Identity Spoofing**: Creating a `resume` with `ownerId: "victimUid"` -> DENIED
6. **Cross-User PII Read**: Non-admin reading `/users/{otherUid}` or `/resumes/{otherId}` -> DENIED
7. **Self-Approval Shortcut**: Student updating `templateSubmissions/{id}` to `status: "approved"` -> DENIED
8. **ID Poisoning**: Creating `/departments/` with a 500-char ID or invalid chars -> DENIED
9. **Value Poisoning**: Setting `title` to a number or 5,000-char string -> DENIED
10. **Immutable Field Overwrite**: Updating `createdAt` or `ownerId` on an existing `pressReleases` doc -> DENIED
11. **Fake Timestamp**: Submitting a client-forged `createdAt: "2020-01-01"` -> DENIED
12. **Blanket List Scraping**: Listing `/users` or `/resumes` as an unprivileged user -> DENIED
