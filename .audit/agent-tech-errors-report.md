# Subagent B — Technical errors + bugs hunt

## Compiler/lint
- npx tsc --noEmit: exit 0, ZERO type errors.
- npx eslint .: 0 errors, 1 warning (measure-reference-site.mjs unused var — repo-root helper, not app code).
=> All real findings are logic/runtime issues invisible to tooling.

## P0
- app/api/attachments/[key]/route.ts:39-46 + lib/storage.ts: uploaded image/svg+xml served Content-Disposition:inline same-origin -> embedded <script> runs with httpOnly cookies = stored XSS / action forgery. No content-type allowlist; missing nosniff. Auth itself correctly enforced. Fix: raster-only allowlist (no svg), attachment disposition + CSP sandbox, nosniff.

## P1
- lib/ratelimit.ts:80-83: checkLimit never tests res.success; tooMany() zero call sites; login/public limiters dead => ALL rate limiting decorative, nothing ever 429s.
- orgs/[id]/members/[userId]/route.ts:19-25: forwards USER id where better-auth expects MEMBER id (verified vs installed 1.6.29 adapter) => member removal ALWAYS fails ("Couldn't remove member").
- Idempotency keys deterministic + outbox rows never deleted + status cycles allowed => second identical transition/assignment = unique violation AFTER update commits => user sees 500 though change succeeded; that transition's emails+in-app notifications silently lost. Fix: onConflictDoNothing.
- requests/[id]/page.tsx:63-68 vs rbac.ts:107-113: UI Manage card shown to client org owners but server requires global staff => every attempt 403 banner. (CONFIRMS lead auditor). Also [id]/route.ts PATCH counts org owner/admin as staff-like — sibling routes disagree.
- comment-thread.tsx:82,178: own just-posted attachments invisible until reload. (CONFIRMS subagent A)
- dashboard/page.tsx:43-44 + new/page.tsx:16-18: zero-org users => infinite spinner / permanently disabled Submit with no message.

## P2
- admin search per keystroke, no AbortController/stale guard -> out-of-order overwrites.
- pageSize 50 caps everywhere, no pagination UI; stat cards from loaded page only.
- Upload-before-comment leaves orphan attachment rows (commentId NULL) forever.
- URL.createObjectURL per render never revoked (blob leak per keystroke).
- sendResetPassword no-op; zero forgot/reset code (CONFIRMS subagent A).
- storeId not validated against org (cross-org store attach possible).
- Non-atomic request create: row inserted before file saves; mid-loop failure leaves partial live request; no transactions anywhere.
- storage.ts SAFE_EXT doubled-backslash regex matches nothing real => keys always .bin (cosmetic).
- cron/emails public when CRON_SECRET unset in prod.
- Analytics 'Overdue' ignores dueDate (=untouched 7d+); digest emails drop item detail while marking sent.

## Minor/P3
Duplicate Shopify domains allowed; comment notifications skip non-assigned staff; app-shell polls 50-row list every 60s for one number; DELETE blob cleanup swallowed; countSentInHour N+1; null-email recipient enqueues ''; MemoryLimiter per-instance (dev).

## Verified NOT bugs (important negatives)
Double-submit guarded by Polaris loading state; pagination math correct; no unbounded queries; no hydration risk; error shapes consistent {error,code[,issues]}; better-auth otherwise used correctly — removeMember arg semantics is the single misuse.

## Silent-failure inventory (12 paths)
Worst two: #2 dead-end New Request form for org-less users (blocks adoption outright) and #10 email failures recorded only in DB, never surfaced => clients silently stop receiving status-change emails, recreating the WhatsApp-chasing problem handld exists to kill.
Full list in AUDIT-REPORT.md at repo root (written by this agent).
