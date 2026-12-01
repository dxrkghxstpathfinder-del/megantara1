# Security Specification — LensaAudiens

## 1. Data Invariants
1. **Strict Ownership**: Every document in `campaigns`, `audiences`, `audience_segments`, `audience_profiles`, `campaign_strategies`, `campaign_activities`, `campaign_metrics`, and `campaign_reports` MUST have `ownerId == request.auth.uid`.
2. **Relational Integrity (Master Gate)**: All campaign-scoped documents (`audiences`, `audience_segments`, `audience_profiles`, `campaign_strategies`, `campaign_activities`, `campaign_metrics`, `campaign_reports`) MUST reference an existing `campaignId` whose `campaigns/{campaignId}.ownerId == request.auth.uid`.
3. **PII Isolation**: User documents in `/users/{userId}` contain `email` and `displayName`; only the owning user (`request.auth.uid == userId`) can read or write them.
4. **Temporal & Identity Immutability**: `createdAt` and `ownerId` (and `campaignId` on child entities) are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
5. **Terminal State Locking**: Once a `campaign_reports` document transitions to `status == 'finalized'`, subsequent updates are blocked to preserve audit integrity.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading `/campaigns` or creating a campaign without `request.auth`.
2. **Owner Spoofing on Create**: Creating `/campaigns/c1` with `ownerId: "other_uid"` when signed in as `uid_a`.
3. **Cross-User Campaign Hijack on Update**: Updating `/campaigns/c1` belonging to `uid_a` while signed in as `uid_b`.
4. **Orphan Child Creation**: Creating `/audiences/a1` referencing a non-existent `campaignId: "missing_camp"`.
5. **Cross-Tenant Child Attachment**: Creating `/audiences/a1` with `ownerId: "uid_b"` referencing `campaignId` owned by `uid_a`.
6. **Shadow Field Injection**: Creating or updating `/campaigns/c1` with an undeclared ghost field `{ "isVerified": true }`.
7. **PII Cross-Read**: Signed-in `uid_b` calling `get` or `list` on `/users/uid_a`.
8. **Query Scraping (`list` without filter)**: Calling `list` on `/campaigns` or `/audiences` without `where('ownerId', '==', auth.uid)`.
9. **Path ID Poisoning**: Creating `/campaigns/invalid$id!with*spaces` or a >128 char document ID.
10. **Array Overflow / Resource Exhaustion**: Passing 25 items in `targetPlatforms` or `interests` (exceeding `<= 10` limit) or a >10KB string in `name`.
11. **Timestamp Forgery**: Creating a document with a backdated `createdAt` not equal to `request.time`.
12. **Terminal Report Tampering**: Updating a `campaign_reports` document whose existing `status == 'finalized'`.
