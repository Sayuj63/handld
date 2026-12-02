# Lead auditor independent findings (own code read — merge with subagent reports)

## Confirmed bugs (verified in code by lead auditor)

1. [P0-mobile] components/app-shell.tsx:174 — <Frame showNavigationToggle={false}>. Polaris Frame hides the
   sidebar on small screens; the burger toggle is the only way to open it, and it's disabled. Mobile clients
   likely cannot reach Dashboard/New request/Settings at all. THE adoption killer for a WhatsApp-replacement
   (clients live on phones). Fix: showNavigationToggle + mobile nav audit of every page.

2. [P1] app/(app)/requests/[id]/page.tsx:63-68 — canManage checks ORG role (owner/admin) but server
   (lib/rbac.ts:107-113 requireRequestManager) requires GLOBAL team_member/super_admin. Client owners see the
   Manage card, pick a status, hit "Update status" -> guaranteed 403 "Only staff can update request status".
   Misleading affordance; also assignee dropdown lists client-side members then fails on PATCH.
   Fix: mirror server rule in UI (me.isSuperAdmin || globalRole==='team_member').

3. [P1] app/(app)/dashboard/page.tsx:69-72 — Open/In-review/Completed stat cards computed from the loaded
   page of requests (pageSize=50), not server totals. With >50 requests the numbers lie -> destroys the
   "single source of truth" trust the product needs. Fix: return status counts from API.

4. [P1] app/(app)/dashboard/page.tsx:74-80 — if /api/orgs succeeds but loadRequests fails, error state is set
   but never rendered (early return requires !orgs.length). User sees stale/empty list, no message. Silent failure.

5. [P1] components/request-form.tsx + comment-thread.tsx — DropZone onDrop silently slices to 5
   ([...prev, ...dropped].slice(0,5)); picking 4 files with 3 slots left silently drops one, no message.
   WhatsApp never silently discards user media.

6. [P1] request-form submit: compressImageFiles(files) runs at click-time on ALL files (drag-dropped files are
   NOT pre-compressed, only pasted ones are) -> multi-second freeze on submit with only a spinner; on weak
   mobile connections looks hung; no per-image progress. Also double-compresses pasted files.

7. [P1] No draft persistence on request form — accidental back-nav loses typed title/description. WhatsApp
   drafts survive; expectation is they survive here too.

8. [P1] Submit button disabled when title empty / description <5 chars with NO inline explanation — user
   doesn't know why they can't submit (WhatsApp never blocks sending). Add helper text / errorText.

9. [P1] Attachments + comment attachments render as "📎 filename" text chips (requests/[id]/page.tsx:204-232,
   comment-thread.tsx:178-186) — screenshots are the core artifact of this product and they're not shown
   inline as thumbnails/lightbox. Far below WhatsApp's media experience. Add image grid + lightbox.

10. [P1] No live updates: request detail + comments load once; new comments/status changes by the other party
    appear only after manual reload. Conversation feel requires polling or SSE. (Bell polls 60s in app-shell,
    but the page itself is stale.)

11. [P2] lib/constants.ts STATUS_TONES: submitted=info and in_review=info; acknowledged=attention and
    in_progress=attention — two pairs of states share identical badge colors, violating PRD §10
    "status readable at a glance without reading text". Give each state a distinct tone or add icons.

12. [P2] request-form/comment-thread: URL.createObjectURL(f) called during render for thumbnails — leaks
    object URLs on every re-render; also X-remove and "edit" chips are bare divs with onClick (no keyboard
    access, ~14px hit targets — below 44px mobile minimum).

13. [P2] Comment composer sits ABOVE the thread; no Enter-to-send; no optimistic append (slow networks feel
    laggy vs chat). Consider bottom-anchored composer + optimistic UI.

14. [P2] app-shell.tsx:123-169 — bell menu is a single "View all notifications" link; no preview list, so
    checking one notification = 2 navigations. Also unread badge polls 60s only while page open.

15. [P2] dashboard/page.tsx:135 status filter Select has label="" (renders floating blank label); no search
    box on client dashboard (admin has search) — clients with history can't find old requests.

16. [P2] request-form.tsx:31 — initialOrgId/orgs[0] default; store select defaults to "All stores" — for
    multi-store clients the request may be ambiguous; consider requiring explicit store when >1.

## Positives (keep)
- Server-side RBAC + tenant isolation is genuinely solid (lib/rbac.ts, resolveOrgId).
- api-client has good error surfacing incl. 413 friendly message.
- Empty states on dashboard/list exist and are well-worded.
- Status transition rules enforced server-side against PRD state diagram; audit trail on transitions.
- Email outbox with idempotency/debounce/digest is above-MVP thinking.

## Open questions for synthesis
- Does admin queue page have pagination/search? (agent A/B to confirm)
- Do invite/sign-in flows handle expired tokens gracefully? (agent A)
- Does typecheck/eslint pass? (agent B)
- Mobile: confirm Frame nav behavior + Polaris responsive gaps (agent D)
- Research: migration playbook specifics (agent C)
