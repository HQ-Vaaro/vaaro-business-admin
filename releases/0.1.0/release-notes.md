# Vaaro Admin 0.1.0 (Slice 1): release notes

**Outcome:** Vaaro staff can sign in with Google plus an authenticator code and approve or reject salon applications within one working day. It is tested on the local stack only; it has **not yet run on staging or production**.

## What you get

- **Sign-in:** Google, limited to invited people on the company domain, then a 6-digit authenticator code. A customer or salon owner can never reach the admin, even with an authenticator.
- **Approval queue:** oldest first, with Overdue and Resubmitted marks, the owner's phone with a Call link, a shop-front photo, shop proofs behind a 5-minute logged link, Approve (owner told by WhatsApp) and Reject (reason required; the owner sees it and can resubmit). Two people deciding at once: one wins, the other is told "already reviewed".
- **Suspend and unsuspend** a salon, with a reason.
- **Search** salons and customers. Phone numbers are masked; a support or super-admin user can reveal one with a reason (at most 50 a day), and every reveal is logged. Walk-in customers of salons are invisible to admins.
- **Audit log** (super-admin only): who did what, when (IST), with a nightly tamper check and a banner that shows "Chain intact" or "Chain broken".
- **Roles:** super_admin (max 2), ops, support, finance, each seeing only their own screens.

## What it does not do yet

Booking lookup, rating moderation, privacy-request tools, a settings editor, an admin invite screen (invites go through the Supabase SQL editor), emailed reveal digests and a Gujarati or Hindi admin. These are Slices 2 and 3.

## Known differences and honest risks

- **"Viewed" means "link issued".** Storage cannot tell us whether the image loaded.
- **Hosted behaviour is unproven.** See the "not yet verified" list in `security-check-results.md`. The first staging sign-in is the real test of the sign-up hook and the fresh-code rule.
- **The 8-hour session limit needs the Supabase Pro plan.** Without it, sessions are longer.
- **Deleting only the newest audit rows is not detectable** by the chain check (accepted for the pilot).
- A fresh-code window (`admin_stepup_minutes`, 15) is a proposed default; the rule is not yet in the rule book. It applies to approve and reject as well as proof links, reveals, customer records and suspend.

## Measured (local)

- Database tests: 1071 pgTAP tests, all pass.
- Browser tests: `E2E_STACK=1 pnpm e2e` (then in `tech/apps/web-admin` of the main repository), 43 of 43 pass on the local stack.
- Size: first-load JavaScript about 70 KB gzip per page against the 150 KB limit (TE-06).

## Before use

Founders follow `docs/admin-setup.md` on staging, run its checks, then repeat on production. Daily use: `docs/admin-runbook.md`.
