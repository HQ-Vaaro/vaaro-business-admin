# Backend needs for Admin v2 (001-admin-v2)

For a backend session in `HQ-Vaaro/vaaro` (TE-18: migrations, pgTAP, Edge Functions live there). The Admin UI is built against the current contract first; each blocked call sits behind `// TODO(BACKEND-NEEDS N-xx)` and shows the design's real state.

Checked against: this repo's `src/db/database.types.ts` (contract pin `lastMigration 20261212000067`) and `vaaro` `feat/phase-1a` migrations up to `20261212000086`.

Rules added 16 Dec on `vaaro` `feat/phase-1a` (commit bf8d135 and later): PR-27 resend, PR-28 review lock, PR-29 bell, PR-30 code lock, PR-31 needs attention, BK-27 booking reference, BK-25 cancel reasons. A backend session (build-admin-v2-backend) builds N-01..N-12 and sends the regenerated contract.

Tags: **rule ok** = a decided rule covers it, build it. **needs /rule** = open proposal, decide first, do not build ahead of the founders.

| # | What | Screens | Status |
|---|---|---|---|
| N-01 | Sync the contract: merge `feat/phase-1a` (migrations 068..086) and run `pnpm sync-types` here | A-004, A-008, A-037 | rule ok, already built |
| N-02 | Account locked state after wrong authenticator codes | A-008 | rule ok (PR-30), new |
| N-03 | Dashboard week figures | A-011, A-012, A-014 | rule ok (PR-24), new |
| N-04 | Bookings list fields and filters | A-049, A-054 | rule ok (BK-27, PR-31), extend |
| N-05 | Cancel a booking as Vaaro | A-050..A-053 | rule ok (BK-25), new |
| N-06 | Resend the confirmation on WhatsApp | A-050 | rule ok (PR-27), new |
| N-07 | Review lock, take over, review next free | A-018, A-024, A-026, A-011 | rule ok (PR-28), new |
| N-08 | Appeals list and decision | A-011 (count) | rule ok (PR-26), new |
| N-09 | Audit log before/after (no IP) | A-069, A-070 | rule ok (TE-19), extend |
| N-10 | Salon detail fields | A-036, A-040 | rule ok, verify/extend |
| N-11 | Suspend preview (who is told) | A-038, A-039 | rule ok (PR-21), new |
| N-12 | Bell count and list | every page | rule ok (PR-29), new |
| N-13 | `rewards_enabled` settings row (Pilot mode chip) | every page | rule ok (FE-10), new |

## N-01 Contract sync (already built in `vaaro`)
`20261212000084_admin_recovery.sql` has `admin_recovery_codes_generate()`, `admin_recovery_codes_left()`, `admin_reset_mfa(target uuid, reason text)` and the `admin-recovery` / `admin-reset-mfa` Edge Functions; 081 `admin_customer_block/unblock`; 082 `admin_customer_export`, `admin_fee_ledger`; 083 categories; 085 `admin_proof_access`, `admin_salon_detail` (changed); 086 `admin_suspend_salon` (one message). This repo's types stop at 067 (+ some 080). Ask: once `feat/phase-1a` is on `main`, bump `db-contract.json` and regenerate types. Needed for "Use a recovery code" (A-004, A-008).

## N-02 Locked out (A-008), TE-19
Supabase Auth has rate limits on `mfa.verify` but no account lock. Proposal:
- `admin_mfa_failed()` returns `jsonb {locked boolean, tries_left int}`; called after a wrong code (authenticated, aal1). Locks after `admin_mfa_max_tries` (⚙, suggest 5) in 15 minutes.
- `admin_mfa_lock_status()` returns `jsonb {locked boolean, locked_at timestamptz}`; aal1.
- PR-30: `admin_mfa_max_tries` (5) and `admin_mfa_lock_minutes` (15). Lock cleared by `admin_reset_mfa` (other Super Admin) or a recovery code. Audit row `mfa_locked`. Roles: every admin for self.
- Until built: the UI shows A-008 when `mfa.verify` returns HTTP 429.

## N-03 Dashboard week (A-011, A-012, A-014), PR-24, PR-06, FE-01
New `admin_dashboard_week(p_week_start date default null)` (null = last full IST week Mon..Sun), returns `jsonb`:
- `week {start, end}`
- `review {waiting int, overdue int, oldest_hours numeric, next: [{salon_id, name, area, waiting_hours, overdue, resubmission}] (5, oldest first)}`
- `kpi {weekly_active int, live int, plan_active int|null, repeat_rate numeric, repeat_num int, repeat_den int, approval_median_minutes int (working hours, Sundays off), bookings_total int, by_source {marketplace, own_channel, walk_in, phone}}`
- `active_per_week: [{week_start, active int, plan int|null}]` from pilot start (plan from the PR-03 pace setting)
- `onboarding {started, sent, approved, live}` pilot to date; `marketplace {sent, accepted, done}` last full week
- `needs_you {flagged_salons [{id,name,average}], suspended_today [{id,name,at,by,upcoming int,messaged int,waiting_meta int}], templates_waiting int, messages_waiting int, appeals_open int (N-08), privacy_open [{id, kind, due}]}`
Roles: super_admin, ops, finance (dashboard per ROLE_NAV). No audit (read). Cost: one call per page load (TE-06 no waterfall).

## N-04 Bookings list (A-049, A-054), BK-01, DA-03
Extend `admin_find_bookings` returns with `code text` (VR-xxxxx), `created_at`, `area`, `customer_phone_masked`, `added_by_salon boolean`, `services text[]`; args `p_source booking_source`, `p_area uuid`, `p_attention boolean` ("Needs attention": define in the rule or setting, suggested: requested past half the expiry window, or a WhatsApp send failed). Masking stays server-side (DA-03).

## N-05 Cancel a booking as Vaaro (A-050..A-053), BK-25, FE-01, PR-20
`admin_cancel_booking(p_booking uuid, p_reason_code text, p_note text) returns jsonb {status, customer_told text}`
- Roles: ops, super_admin, support (BK-25 "Vaaro ops/support"). Step-up: fresh authenticator code (PR-20, `admin_stepup_minutes`).
- Only from `requested` or `confirmed`; not a no-show; no charge; the slot is freed.
- Reason from the BK-25 list: customer asked, salon asked, duplicate, other; a written note is always required.
- Enqueue ONE WhatsApp message `booking_cancelled_by_vaaro` (gu/en/hi, needs Meta approval). If the template is not approved, return `customer_told = 'phone'` so the UI says Ops phones the customer.
- Audit row `booking_cancelled_by_vaaro` with before/after status, reason, note. `admin_booking_timeline` must show the event with actor name and role.

## N-06 Resend the confirmation (A-050)
`admin_resend_confirmation(p_booking uuid, p_reason text) returns void`; ops, support (and super_admin); only accepted, not cancelled or done; at most once per `resend_confirmation_minutes` (PR-27, default 10) per booking; audited.

## N-07 Review lock, take over, next free (A-018, A-024, A-026), PR-28
- `admin_review_open(p_salon uuid) returns jsonb {locked_by_id, locked_by_name, opened_at, mine boolean}` (claims if free; lock lasts `review_lock_minutes`, PR-28, default 15)
- `admin_review_take_over(p_salon uuid, p_reason text) returns void` (audited; the other reviewer is told in the panel)
- `admin_review_next_free() returns uuid` (oldest not locked by someone else)
- `admin_review_queue` gains `locked_by_name text`.
- `admin_review_salon` refuses a decision while someone else holds the lock.
Until the functions exist the UI builds the states and keeps the calls behind TODOs.

## N-08 Appeals (PR-26)
`admin_appeals_list(p_status text default 'open')` returns `{id, kind ('customer'|'salon'), subject_id, subject_name, received_at, decided_by, blocked_by}`; `admin_appeal_decide(p_appeal uuid, p_uphold boolean, p_reason text)`: super_admin, must differ from the one who blocked or suspended, step-up, audited, the person told once (template). Only the dashboard count is on an approved screen; the list page needs a design before it is built (TE-21).

## N-09 Audit before/after and IP (A-069, A-070), TE-19
`admin_audit_log` returns add `before jsonb`, `after jsonb`, `target_label text` (no IP column: backend decision 16 Dec; the UI drops the IP the design shows) (salon name, booking code, setting key) so rows read in words. Append-only unchanged.

## N-10 Salon detail (A-036, A-040)
Confirm `admin_salon_detail` (085) returns: `live_since`, `bookings_28d {total, marketplace, own_channel, walk_in_phone}`, `rating {average, count, flagged}`, `today {total, booked, walk_in}`, `last_active {at, app, platform}`, `approval {minutes, by_name}`, `profile {address, business_phone, hours, services_count, from_price_paise, team[], auto_accept, app_joins}`, `owner_phone_masked`, `media {photos, videos, logo, front}`, `suspension {at, by_name, reason (staff only), upcoming_kept, messaged, waiting_meta}`. Owner phone reveal = existing `admin_reveal_phone` (DA-19, audited).

## N-11 Suspend preview (A-038, A-039), PR-21
`admin_suspend_preview(p_salon uuid) returns jsonb {upcoming int, customers int, template_ready {gu,en,hi boolean}}` so the dialog can say who is told before confirming. Read only; ops, super_admin.

## N-12 Bell count
PR-29: the bell counts items waiting on the admin's role (salons awaiting review for ops/super_admin, open appeals for super_admin, flagged ratings for support/super_admin, template status for super_admin); opening it lists them.

## N-13 `rewards_enabled` setting (FE-10)
The top bar shows "Pilot mode" on every page (design). FE-10 names the switch `rewards_enabled` (false in the pilot), but no settings row exists. Add it to `admin_settings` (super_admin only, audited like every setting) and expose it in `admin_me()` (one boolean, so the shell needs no extra call). Until then the chip is fixed to Pilot mode with a `shortcut:` comment.
