# Security Specification — Insanos MC Blog

## Data Invariants
1. Public visitors can read (`get`, `list`) `posts`, `events`, `instagramPosts`, and `siteSettings` (no PII stored in these collections).
2. Only verified admins (`isAdmin()` — bootstrapped email `francis.augusto@gmail.com` with `email_verified == true` or document existence in `/admins/{uid}`) may create, update, or delete blog content, events, Instagram references, or site settings.
3. No user can write to `/admins/{userId}` from the client SDK (prevents self-assigned privilege escalation).
4. Every document ID passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`).
5. Every string enforces `.size()` bounds verbatim from `firebase-blueprint.json`.
6. Every list field enforces `.size() <= MAX` and checks element type on index `0` when non-empty.
7. Every `create` enforces `hasAll` + `hasOnly`, `authorId == request.auth.uid`, and `createdAt == request.time`.
8. Every `update` wraps with `isValid[Entity](incoming())`, uses `affectedKeys().hasOnly(...)`, enforces immortal `createdAt` & `authorId`, and `updatedAt == request.time`.

## Dirty Dozen Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated `create` on `/posts/p1`.
2. Non-admin verified user `create` on `/posts/p2`.
3. Admin with `email_verified: false` spoofing `francis.augusto@gmail.com` writing `/siteSettings/main`.
4. Shadow update adding `"isAdmin": true` to `/posts/p1`.
5. Oversized `title` (141+ chars) on `/posts/p3`.
6. Invalid `slug` with uppercase/spaces `"Bad Slug!"` on `/posts/p4`.
7. Spoofed `authorId` not matching `request.auth.uid` on `/events/e1`.
8. Client-spoofed `createdAt` timestamp on `/events/e2`.
9. Oversized `galleryUrls` array (17 items) on `/events/e3`.
10. Non-Instagram URL `"https://evil.example/p/abc"` on `/instagramPosts/ig1`.
11. Poisoned doc ID `"a".repeat(200)` on `/posts/<long>`.
12. Self-elevation write to `/admins/{myUid}` by any client.
