# Samaria Tech — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: Any collection not explicitly declared (`contact_inquiries`, `scope_briefs`, `admins`) is completely unreadable and unwritable.
2. **Strict PII Isolation**: `contact_inquiries` and `scope_briefs` contain sender PII (`name`, `email`, `company`, `message`, `notes`). Public and standard authenticated users MUST NEVER be able to `get`, `list`, `update`, or `delete` any lead document. Only verified Samaria Tech admins (`isAdmin()`) may read, list, triage, or delete leads.
3. **Public Lead Submission Integrity**: Unauthenticated visitors may `create` new documents in `contact_inquiries/{inquiryId}` and `scope_briefs/{briefId}` ONLY if every field satisfies strict schema types, enum allowlists, length ceilings, regex patterns, bounded capability arrays (`<= 6`), initial `status == 'new'`, valid document ID (`isValidId`), and exact server timestamp (`createdAt == request.time`).
4. **No Shadow Fields**: Both `hasAll()` and `hasOnly()` enforce exact field sets on `create`, and `affectedKeys().hasOnly(['status', 'updatedAt'])` enforces admin-only status transitions on `update`.
5. **Immutable Origin Fields**: `referenceCode`, `name`, `email`, `createdAt`, and architectural parameters cannot be altered after creation.
6. **Verified Admin Only**: Bootstrapped admin email (`edwardmagejo@gmail.com`) MUST also satisfy `request.auth.token.email_verified == true` to block email-spoofing attacks. No user may self-register into `/admins/{uid}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection (ContactInquiry)**: Valid inquiry + extra field `isAdmin: true`. -> MUST FAIL (`hasOnly`).
2. **Shadow Field Injection (ScopeBrief)**: Valid scope brief + extra field `internalScore: 999`. -> MUST FAIL (`hasOnly`).
3. **Spoofed Client Timestamp**: `createdAt` set to a backdated client timestamp instead of `request.time`. -> MUST FAIL (`createdAt == request.time`).
4. **Status Shortcutting on Create**: Creating a lead with `status: "reviewed"` or `status: "archived"` instead of `"new"`. -> MUST FAIL (`data.status == 'new'`).
5. **Document ID Poisoning**: Creating `/contact_inquiries/../../admins/evil` or a 200-char junk ID. -> MUST FAIL (`isValidId`).
6. **Denial-of-Wallet Oversized Message**: `message` containing 50,000 characters (`> 4000`). -> MUST FAIL (`size() <= 4000`).
7. **Invalid Email Pattern**: `email: "not-an-email"`. -> MUST FAIL (`matches(...)`).
8. **Invalid Reference Code Pattern**: `referenceCode: "FAKE-123"`. -> MUST FAIL (`matches('^SAMARIA-INQ-[A-Z0-9]{6,10}$')`).
9. **Unbounded or Invalid Capabilities Array**: `capabilities` with 7 entries or unknown capability `"root-shell"`. -> MUST FAIL (`size() <= 6 && hasOnly(...)`).
10. **PII Blanket Read Attempt**: Signed-in non-admin user attempts `get` or `list` on `/contact_inquiries` or `/scope_briefs`. -> MUST FAIL (`isAdmin()`).
11. **Unverified Admin Email Spoof**: Auth token claims `email: "edwardmagejo@gmail.com"` with `email_verified: false`. -> MUST FAIL (`email_verified == true`).
12. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempts `create` on `/admins/{uid}` with `role: "admin"`. -> MUST FAIL (`isAdmin()`).
