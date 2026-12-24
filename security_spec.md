# ZYVALIN ECHOFORM Security Specification

## Data Invariants
1. A user's private `realName` and `email` exist exclusively in `/users/{userId}/private/info` and must never appear in `/users/{userId}` or `/usernames/{username}`.
2. Self-registered users can only create `/users/{userId}` with `role == 'user'` and `uid == request.auth.uid`.
3. Every account registration must atomically create `/users/{userId}`, `/users/{userId}/private/info`, and `/usernames/{username}` in a single batch (`existsAfter`).
4. Only verified admins (`request.auth.token.email == 's13854097@gmail.com' && request.auth.token.email_verified == true` or listed in `/admins/{uid}`) may list all private user records or modify `role`.
5. Exact `get` on `/usernames/{username}` returns zero PII (`uid`, `username`, `handle`, `createdAt` only) and `list` is restricted to admins.
6. All timestamps (`createdAt`, `updatedAt`, `grantedAt`) must equal `request.time`.

## Adversarial Payloads ("Dirty Dozen")
1. **Self-assigned admin role on create**: `/users/u1` with `role: "admin"` -> DENIED.
2. **Shadow field injection on profile create**: `/users/u1` with extra key `isVerified: true` -> DENIED.
3. **Spoofed UID**: User `u1` creating `/users/u2` with `uid: "u2"` -> DENIED.
4. **PII leak via public profile**: `/users/u1` containing `realName: "Secret"` or `email: "a@b.com"` -> DENIED.
5. **Cross-user private read**: User `u1` reading `/users/u2/private/info` -> DENIED.
6. **Regular user listing private accounts**: User `u1` listing `/users` without `showProfileInExplore == true` or listing `/users/u2/private` -> DENIED.
7. **Unverified admin email spoof**: Token with `email: "s13854097@gmail.com"` and `email_verified: false` attempting admin list -> DENIED.
8. **Orphaned username claim**: Creating `/usernames/cool_name` without creating `/users/{uid}` in the same batch -> DENIED.
9. **Hijacking existing username**: User `u2` updating or deleting `/usernames/u1_name` -> DENIED.
10. **Role escalation via update**: User `u1` updating own `/users/u1` with `role: "admin"` -> DENIED.
11. **Value poisoning on bio**: Updating `/users/u1` with `bio` > 300 chars or non-string -> DENIED.
12. **Forged client timestamp**: Creating `/users/u1` with backdated `createdAt` != `request.time` -> DENIED.
