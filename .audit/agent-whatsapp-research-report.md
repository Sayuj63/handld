# Subagent C — WhatsApp-replacement research brief
(Method note: session web_search had no API key on this machine; agent verified all sources by direct HTTP fetch. Ziflow bot-gated, unverified.)

## Why WhatsApp wins today
- Native habitat: ~2.9B users 2025, ~69% of internet users ex-China (businessofapps.com/data/whatsapp-statistics).
- Visibility guarantee: ~98% open rates vs email under-delivery (respond.io/blog/whatsapp-business); read receipts = perceived accountability. Email: 62% of companies never reply, avg 12h+, while ~half of customers expect reply <4h (superoffice.com/blog/response-times).
- Response-time expectations collapsed: 54% expect reply <2h (trengo.com/blog/customer-expectations-5-things-that-have-changed).
- Media-first zero-friction input: screenshot-and-send beats forms.
- Where it breaks for the agency: no record/queue/status; approvals in chat are liability not proof (filestage.io/blog/managing-approvals-via-emails); scattered feedback demotivates (Getty/MarkUp.io case study); agencies must manufacture expectation-setting/timelines/auto-updates (teamwork.com client communication guide).

## Benchmark patterns
| Pattern | Best-in-class | Effort |
|---|---|---|
| Feedback pinned on the work | MarkUp.io, Pastel (4x faster approvals claim), Filestage | M |
| Zero-account participation (magic links) | Pastel reviewers, Basecamp invites (workos.com magic-links guide) | S |
| One shared queue | Front omnichannel, Help Scout shared inbox (70% switch-from-email claim) | M |
| Customer-visible status pipeline | Jira Service Management customer portal | S |
| Auto-acknowledgment with expected timing | Help Scout auto-reply guidance, SuperOffice | S |
| Recurring check-ins / digests | Basecamp Automatic Check-ins | S/M |
| Reply-by-email becomes threaded update | Front/HelpScout/Basecamp forwards | L |
| Screenshots first-class | MarkUp/Pastel/WhatsApp itself | S/M |
| Action-prompting empty states | Pastel/Basecamp | S |

## Migration playbook (impact ÷ effort)
1. Magic-link passwordless entry by default (48–65% reuse passwords; <23% use managers — workos.com, stytch.com). S.
2. Instant auto-ack on submit + expected-timing copy ("ack within Xh"). S. (helpscout.com/blog/how-to-write-an-auto-reply-email/)
3. Status-change notifications with deep links = WISMO cure (JSM model). M.
4. Weekly Monday digest per client (Basecamp-style). S.
5. Forward-in legacy threads -> pre-filled request. M.
6. Reply-by-email becomes a comment (absorb old habit before replacing). L — post-adoption.
7. Week-1 process: answer any WhatsApp request with "Logged — track it here [magic link]". Absorb, don't ban.
