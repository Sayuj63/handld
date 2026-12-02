# Sprint 1 — Stop the bleeding

All 10 MASTER-AUDIT Sprint-1 items implemented. **Verified: tsc clean · eslint clean · next build passes.**

## P0 blockers fixed
1. **Mobile navigation restored** — `components/app-shell.tsx`. Polaris v13 uses a *controlled* API (`showMobileNavigation` + `onNavigationDismiss` on Frame, `showNavigationToggle` + `onNavigationToggle` on TopBar) — not the old `showNavigationToggle` prop on Frame. Drawer now opens via the TopBar burger and auto-closes on route change.
2. **Attachment XSS closed (two layers)** — `lib/storage.ts` now enforces a raster allowlist at upload (`assertUploadable`: jpeg/png/webp/gif; SVG deliberately excluded); `app/api/attachments/[key]/route.ts` re-checks at serve time, forces non-rasters to `application/octet-stream` + `attachment`, and always sends `X-Content-Type-Options: nosniff` + `Content-Security-Policy: default-src 'none'; sandbox`. Also fixed the doubled-backslash `SAFE_EXT` regex (keys no longer always end .bin).
3. **Password recovery shipped** — `sendResetPassword` now sends a branded email through Resend (new `passwordResetEmail` template in `lib/email.ts`, idempotency-keyed per token). New pages `/forgot-password` (generic success copy — no account enumeration) and `/reset-password` (token + confirm-field validation). Sign-in gained a "Forgot password?" link.
4. **Org-less dead-ends eliminated** — new shared `components/no-org-state.tsx` ("You're not part of an organization yet" + sign out). Dashboard no longer infinite-spinners (orgs loading state + early NoOrgState return) and surfaces request-load failures instead of swallowing them. `dashboard/new` shows the same state instead of a permanently-dead Submit, and is Suspense-wrapped for `useSearchParams`.
5. **Posted screenshots render immediately** — `components/comment-thread.tsx` keeps attachments in state, optimistically binds uploads to the posted comment, then reconciles against server truth (also picks up concurrent comments).

## Machinery repairs
- **Rate limiting actually rejects** — `checkLimit()` throws 429 via `tooMany()` when the window is spent (was decorative).
- **Member removal works** — route resolves the better-auth member ROW id from (orgId, userId) before calling `removeMember` (was passing userId → always MEMBER_NOT_FOUND).
- **Idempotency conflicts are silent no-ops** — outbox inserts use `.onConflictDoNothing({ target: idempotencyKey })`; legal status cycles/re-assignments no longer cause post-commit 500s that also killed notifications.
- **Email cron guarded** — refuses to run in production without `CRON_SECRET`.

## Robustness boundaries
- `app/error.tsx` (Polaris retry card with digest reference), `app/global-error.tsx` (dependency-free last resort), `app/not-found.tsx` (friendly 404), `app/(app)/loading.tsx` segment skeleton.
- Sign-in honors `?next=` post-login (safe local paths only), Suspense-wrapped.

## Notes
- better-auth 1.6 renamed the client method: `requestPasswordReset` (not `forgetPassword`) — caught by typecheck against installed types.
- New account emails bypass notification preferences by design (critical class).
- Full audit context: `MASTER-AUDIT.md`, `AUDIT-REPORT.md`, `.audit/`.

## Not yet done (Sprint 2+)
Live updates/polling · inline image grid/lightbox · visible status notes · server-truth stats + pagination · draft autosave & compress-on-add · bell previews · distinct badge tones · due-date UI · magic links · digests.
