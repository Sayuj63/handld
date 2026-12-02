# handld — Full UX & Technical Audit

**Goal of this audit:** identify every error and UX gap standing between handld and its PRD mission — replacing WhatsApp/email/DM change requests for 7–8 Shopify clients (>90% portal adoption in 60 days).

**Method:** four parallel specialist audits (UX heuristics · technical errors · mobile/accessibility · competitive research) plus independent lead verification of every P0 claim against source code. Compiler/lint run clean (see below) — **every finding below is a logic/design/runtime issue invisible to tooling.**
Detailed per-auditor reports: `.audit/` directory + `AUDIT-REPORT.md` (technical deep-dive).

---

## 1. Executive verdict

The skeleton is genuinely strong: single-scroll request form (PRD §10 ✓), real empty states, server-side RBAC + tenant isolation, an append-only audit trail, and a WhatsApp-style screenshot annotator that is a true differentiator.

But the product currently **betrays trust at exactly the edge moments where WhatsApp would have saved the client**: lockout with no password recovery, a dashboard that hangs forever if you have no org, your own just-posted screenshot vanishing, a Manage panel that always 403s, and no way to navigate at all on a phone. Meanwhile several "implemented" safety systems (rate limiting, email idempotency) silently don't work.

**Five P0s must be fixed before any client onboarding. They are all small diffs.**

---

## 2. P0 blockers (all independently verified)

### P0-1 · The app is unnavigable on phones
`components/app-shell.tsx:174` — `<Frame showNavigationToggle={false}>`. Polaris hides the sidebar below ~768px; this prop disables the only hamburger that reveals it. **Clients on phones cannot reach New Request / Notifications / Settings at all.** Your users live on WhatsApp mobile — this alone guarantees they bounce back to chat.
**Fix:** one prop (`showNavigationToggle`) + verify each page at 375px.

### P0-2 · Stored XSS via inline SVG attachments
`app/api/attachments/[key]/route.ts:39` — `/^image\//.test(contentType) ? "inline" : "attachment"`; uploads accept `image/svg+xml` verbatim (no allowlist anywhere; `lib/storage.ts`). An uploaded SVG opens same-origin inline → embedded scripts run with the viewer's httpOnly session → authenticated-action forgery. Missing `X-Content-Type-Options: nosniff`.
**Fix:** raster-only allowlist (reject svg), force `attachment` + CSP sandbox header for anything non-raster, add nosniff.

### P0-3 · Password recovery doesn't exist
`lib/auth.ts:78` — `sendResetPassword: async () => {}` is a no-op; sign-in has no "Forgot password?" link; zero reset routes exist. A locked-out client's only recourse is… messaging you on WhatsApp. Every credential failure re-feeds the channel you're killing.
**Fix:** wire Better Auth forgetPassword/resetPassword through your existing outbox/Resend pipeline + sign-in link.

### P0-4 · Org-less users hit an infinite spinner / dead form
Only super_admins create orgs, but open signup exists. For a user with zero orgs: `dashboard/page.tsx:44` returns *before* the try/finally while `loading=true` → spinner forever, zeroed stat cards; `dashboard/new/page.tsx:16-18` swallows the org fetch failure into a permanently-disabled Submit with no explanation. Direct violation of PRD §10 ("empty states matter").
**Fix:** dedicated "You're not part of an organization yet — ask your agency for an invite" state on both pages; decide whether signup stays open.

### P0-5 · Your own just-posted screenshots never render
`components/comment-thread.tsx:82,178` — attachments render from the stale `initialAttachments` prop snapshot; the comment POST response carries no attachment data. Post an annotated image → it's invisible until a full page reload. Screenshots ARE this product's language; this reads as data loss.
**Fix:** keep uploads in state alongside comments (or refetch after post).

---

## 3. P1 majors, grouped by what they break

### A. Trust & status visibility (the "any update?" killers)
| # | Finding | Evidence | Fix |
|---|---|---|---|
| A1 | Status-change notes promised "Visible to the client" but rendered nowhere | `requests/[id]/page.tsx:264` vs timelineLabel :333-352 dropping `metadata.note` | Render note in timeline row |
| A2 | Dashboard stat cards computed from first 50 rows while "Total" uses server truth → visible contradictions past 50 requests | `dashboard/page.tsx:47,69-72` | Server-side counts endpoint |
| A3 | UI shows the Manage/status card to client org owners; server requires global staff → guaranteed 403 banner every time. Sibling routes even disagree on who "staff" is | `requests/[id]/page.tsx:63-68` vs `lib/rbac.ts:107-113`, `[id]/route.ts:94` | Gate widget on global role; unify helper |
| A4 | No pagination anywhere; request #51+ is unreachable despite API support | `dashboard/page.tsx:47`, `admin/page.tsx:47`, `validators.ts:85` | Pagination component both lists |
| A5 | `dueDate` exists schema→API but has zero UI — "when will it be done?", the #1 client question, is unanswerable in-product | grep: no .tsx matches | Surface ETA in header + rows |

### B. Conversation feel (WhatsApp parity)
| # | Finding | Evidence | Fix |
|---|---|---|---|
| B1 | Nothing updates live — detail/comments fetch once; only poller is a 60s unread badge. Both parties stare at stale pages | grep-verified | 15–30s polling or SSE + optimistic append |
| B2 | Attachments render as 📎 filename text chips, not images — feels like FTP, not chat | `requests/[id]:212-228`, `comment-thread:178-185` | Thumbnail grid + lightbox |
| B3 | Composer sits above thread, no Enter-to-send, no autoscroll, flat list though parentId threading exists in API | `comment-thread.tsx:98→161` | Bottom composer + autoscroll |
| B4 | Bell popover contains only "View all notifications" — the pull-back channel is hollow; clicking a notification burns read-state even when it goes nowhere | `app-shell.tsx:161-165`, `notifications/page.tsx:27-32` | Last-5 previews; mark-read only on real navigation |

### C. Submission friction (the #1 adoption risk per PRD §10)
| # | Finding | Evidence | Fix |
|---|---|---|---|
| C1 | Silent truncation to 5 files — drop 7 screenshots, 2 vanish wordlessly | `request-form.tsx:68,164`, `comment-thread:113` | Explicit max-5 feedback |
| C2 | Zero draft persistence — mis-click loses the whole brief → next stop WhatsApp | all fields useState-only | localStorage autosave |
| C3 | Image compression deferred to submit-click (drag-dropped files never pre-compressed) → multi-second frozen spinner on weak connections; pasted files compressed twice | `request-form.tsx:90-93`, `lib/compress-image.ts` | Compress on-add with progress |
| C4 | Submit disabled with no reason (description ≥5 chars rule invisible); buttons are bare onClick so phone-keyboard "Go" is dead | `request-form.tsx:216`, sign-in/request/comment forms | Inline validation + `<form onSubmit>` |
| C5 | Client can't edit own pre-acknowledged request (schema supports it; Delete-only UI) — corrections muddying comment threads | `validators.ts:22` unused | Creator edit while submitted/acknowledged |

### D. Broken machinery (works less than it claims)
| # | Finding | Evidence | Fix |
|---|---|---|---|
| D1 | **ALL rate limiting is decorative** — `checkLimit()` never tests `res.success`; `tooMany()` has zero call sites; nothing ever 429s | `lib/ratelimit.ts:80-83` | Enforce + return 429 |
| D2 | Member removal always fails — userId passed where better-auth 1.6.29 expects member-row id (verified in installed package) | `orgs/[id]/members/[userId]/route.ts:19-25` | Resolve member row first |
| D3 | Deterministic email idempotency keys + never-deleted outbox rows + legal status cycles → second visit to any status = 500 **after** the DB update commits; that transition's notifications silently lost | `db/schema.ts:350`, `status/route.ts:99` | `onConflictDoNothing` |
| D4 | Expired sessions produce cryptic banners everywhere; no 401 redirect; sign-in ignores its own ?next param | `api-client.ts:23`, `sign-in/page.tsx:38` | Central 401 handling |
| D5 | No error.tsx/not-found.tsx/loading.tsx anywhere — raw Next default screens on failure | glob-verified | Polaris EmptyState boundaries |
| D6 | Non-atomic request creation (row inserted before file saves; mid-loop failure leaves partial live request); storeId not validated against org (cross-org attach possible) | `change-requests/route.ts:110,136-170` | Transaction + ownership check |
| D7 | Unprotected email cron when CRON_SECRET unset in prod → anyone can trigger mass flush | `cron/emails/route.ts:12-15` | Refuse in production without secret |

### E. Admin efficiency
Search fires a DB query per keystroke with raced out-of-order responses and no Clear-filters button (copy tells you to clear, UI provides no way) — `admin/page.tsx:44-68,147`.

---

## 4. Silent-failure inventory — errors the user never sees
12 paths inventoried where failures render as nothing (full list in AUDIT-REPORT.md §3). Worst two:
1. **Dead-end New Request form** for org-less users (P0-4 family) — blocks adoption outright.
2. **Email death is invisible**: outbox failures recorded only in a DB column nobody surfaces → clients quietly stop receiving status-change emails → they start chasing you on WhatsApp again. This recreates the exact problem handld exists to solve.
Also notable: store selector vanishes silently, assignee picker degrades to "Unassigned", analytics show em-dashes forever, unread badge freezes, orphaned attachment ghosts accumulate.

## 5. P2 polish backlog (condensed)
- Badge tones collide (Submitted=In review=info; Acknowledged=In progress=attention) — violates PRD "readable at a glance".
- Hardcoded hexes fighting Polaris theming (#2c6ecb links, #d82c0d badges, #e4e5e7 borders…); Tailwind grid inside Polaris pages; emoji beside polaris-icons.
- `URL.createObjectURL` called during render, never revoked → blob leak per keystroke (Safari tab-kill risk).
- Remove-screenshot controls: div-onClick, ~14px targets, not keyboard-focusable; editor swatches 22px labeled by raw hex; canvas pointer-only.
- Zero aria-live/toasts repo-wide; ONE aria attribute total; no prefers-reduced-motion despite GSAP/Lenis scroll-jacking + infinite CSS loops; landing contrast misses (~1.1:1 pre-animation reveal words); landing header hidden ≤640px with no menu.
- window.confirm mixed with Polaris modals; cancel-invitation has NO confirm; shared busy flag spins unrelated admin buttons.
- Settings lacks name edit/password change; staff has no path to view the client-facing dashboard; user-menu org list is a clickable no-op.
- Copy: "All stores" means "no specific store"; desktop-only upload hints ("drag & drop") on touch devices; zod dev-speak leaks into banners; inconsistent time formats (relative vs raw).
- Marketing route ships Polaris provider + GSAP/Lenis + 3 autoplay MP4s + 5 render-blocking font imports.
- Minor/P3: duplicate Shopify domains allowed; comment notifications skip unassigned staff; 60s poll fetches 50 rows for one number; broken SAFE_EXT regex (every storage key .bin); N+1 in countSentInHour; null-email recipients enqueue "".

---

## 6. Why clients default to WhatsApp — and what actually converts them
*(research-verified sources; full brief in .audit/agent-whatsapp-research-report.md)*

**Why WhatsApp wins:** it's muscle memory (~69% of internet users), it *guarantees visibility* (~98% open rates + read receipts vs 62% of companies never answering email, 12h average), response expectations have collapsed (54% want answers <2h), and input is media-first — screenshot-and-send beats any form.

**The wedge:** chat has no record, no queue, no status, no proof — approvals in chat are "a liability rather than proof of anything" (Filestage). Don't out-discipline WhatsApp; **out-see it**: match its speed signals and media-first input, then add the timestamped shared queue chat can't do.

**Migration playbook (impact ÷ effort):**
1. **Magic-link entry everywhere** (S, highest impact) — invites/notification links = one-time login; 48–65% reuse passwords, <23% use managers (WorkOS/Stytch). Kills P0-3 class problems too.
2. **Instant auto-ack on submit** (S) — "Got it — we'll update you by Friday"; reproduces the blue-tick speed signal (Help Scout/SuperOffice guidance).
3. **Status-change emails/in-app with deep links** (M) — the state arrives before the question does; JSM customer-portal model.
4. **Weekly Monday digest per client** (S) — open/in-progress/done; Basecamp check-in pattern. Machinery already exists in your outbox.
5. **Forward-in legacy threads** (M) — a portal address that turns forwarded WhatsApp/email history into pre-filled requests.
6. **Reply-by-email becomes a comment** (L — after adoption) — absorb the old habit before replacing it (the Help Scout playbook).
7. **Process rule for week 1:** answer any WhatsApp request with "Logged — track it here [link]". Absorb, don't ban.

Benchmark patterns worth copying: pinned-on-the-work feedback (MarkUp.io/Pastel — extend your existing annotator), client-visible pipeline (JSM), shared queue with saved views (Front/HelpScout), action-prompting empty states (PRD §10).

---

## 7. Recommended sequence

**Sprint 1 — Stop the bleeding (P0s + one-liners):**
P0-1 nav toggle · P0-2 SVG allowlist+headers · P0-3 password reset · P0-4 org-less states · P0-5 persist comment attachments · enforce rate limiting (D1) · idempotency onConflictDoNothing (D3) · fix removeMember arg (D2) · error/not-found boundaries (D5) · cron guard (D7).

**Sprint 2 — Make it feel alive (adoption):**
live polling/optimistic comments (B1) · inline image grid/lightbox (B2) · status notes visible (A1) · server-truth stats + pagination (A2/A4) · draft autosave + compress-on-add + max-5 feedback (C1-C3) · form wrappers + inline validation (C4) · 401 redirect + ?next (D4) · bell previews + read-on-navigate (B4) · distinct badge tones + due-date surfacing (§5).

**Sprint 3 — Migration mechanics (replace WhatsApp):**
magic-link auth · auto-ack emails · deep-linked notifications · weekly digest cron · creator edit-before-acknowledge (C5) · debounced search + saved views (E) · mobile polish pass (touch targets, sticky submit, "Tap to add").

**Later / differentiators:** anchored pins on screenshots (extend the annotator) · forward-in address · reply-by-email comments · SLA flags · PDF/CSV monthly report (PRD Phase 3) · reduced-motion + a11y sweep · performance diet for the landing page.

---

## 8. What's already good (protect these)
Single-scroll form ✓ · warm human copy ✓ · drag-drop AND paste upload with honest 413 message ✓ · screenshot annotator (pen/arrow/text/undo) ✓ · real empty states ✓ · plain-language status labels ✓ · server-side RBAC + tenant scoping done right ✓ · audit trail + transition rules enforced ✓ · email outbox with debounce/digest/caps design ✓ · typecheck clean, consistent API error shapes, no hydration hazards, double-submit guarded by Polaris loading states ✓.

*Compiled from: lead-auditor-notes.md, agent-ux-flow-report.md, agent-tech-errors-report.md (AUDIT-REPORT.md), agent-mobile-a11y-report.md, agent-whatsapp-research-report.md.*
