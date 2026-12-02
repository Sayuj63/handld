# Subagent A — UX heuristic audit (VERIFIED findings)

## P0
1. No password recovery. lib/auth.ts:78 sendResetPassword no-op; no "Forgot password?" on sign-in. Lockout re-routes clients to WhatsApp.
2. Org-less self-signup users hit INFINITE SPINNER: dashboard/page.tsx:44 returns before finally while loading=true; stats zeros; no empty state. Need dedicated "awaiting invite" state.
3. Own just-posted comment attachments never render: comment-thread.tsx:178 filters stale initialAttachments prop snapshot.

## P1 (12)
- Status-change notes promised "Visible to the client" but never rendered on request page (timeline drops metadata.note).
- Zero realtime anywhere; only 60s unread-badge poll. Detail/comments fetch-once.
- Silent slice(0,5) screenshot truncation on paste/drop (request-form :68/:164, comment-thread :113).
- No draft persistence on New Request form.
- Expired sessions -> generic 401 banners; no redirect to /sign-in?next; sign-in ignores ?next (always pushes "/").
- Dashboard stat cards computed from first 50 rows vs server total -> contradictory numbers.
- No pagination UI anywhere despite API page param; >50 requests unreachable.
- Attachments as filename chips not inline images.
- No error.tsx / not-found.tsx / loading.tsx boundaries at all.
- Admin search fetches per keystroke (no debounce); empty state says "clear filters" but offers no button.
- Client cannot edit own pre-acknowledged request (validators support it; no UI).
- Notification click marks read even when payload.url missing; bell popover empty of previews.

## P2 highlights
- Status tone collisions (submitted/in_review both info; acknowledged/in_progress both attention).
- dueDate exists schema->API but zero UI (the #1 client question "when?").
- Rows lack last-activity snippet/assignee preview.
- Disabled submit without reason; "All stores" misleading label; zod dev-speak leaks via body.error passthrough.
- image-editor hex tooltips as aria-labels; text input clamped left 120px; destructive Clear unconfirmed.
- window.confirm mixed with Polaris modals; cancel-invite has NO confirm; shared busy flag spins unrelated buttons.
- Settings lacks name edit/password change; staff can't view client dashboard; no-op user-menu item.
- Invite failure links to marketing landing; composer above thread, no autoscroll, flat list despite parentId support.
- Div onClick notification cards (no keyboard); inconsistent time formats; hardcoded hexes; Tailwind grid inside Polaris pages; URL.createObjectURL leaks.
- useSearchParams without Suspense in dashboard/new — build/prerender risk.

## Good (keep)
Single-scroll form per PRD; human copy; drag-drop+paste+compression+honest 413; annotate editor differentiator; real empty states; plain status labels; creator delete rules; email outbox design.

## Their Top 10
1 Password reset; 2 kill org-less spinner + gate signup; 3 persist composer attachments in state;
4 live updates (poll/SSE ~20s + optimistic append); 5 render status notes on page; 6 inline screenshot grid/lightbox;
7 draft autosave + disabled-reason + max-5 feedback; 8 central 401 -> /sign-in?next honored;
9 server-truth counts + pagination + debounced search/clear-filters; 10 polish pass (tones, due date, modals, boundaries, theming).
