# Admin 0.1.0 security check results

Status as of the local runs on 14 Dec 2026: pgTAP 1071 of 1071 pass; `E2E_STACK=1 pnpm e2e` (then in `tech/apps/web-admin` of the main repository) 43 of 43 pass; both on the **local stack**. "Pass (local)" does not mean verified on hosted Supabase; see the last section. Test files are under `tech/backend/supabase/tests/` (SQL) and `tech/apps/web-admin/e2e/` (browser); Edge Function tests under `tech/backend/supabase/functions/admin-proof-link/handler.test.ts`.

| ID | Check | Covered by | Status |
|---|---|---|---|
| AUTH-09 | Admin needs an invited Google account on the allowed domain, then a TOTP code (aal2); no invite means no profile or role | `admin_identity.test.sql` (invite claimed, no invite no profile, `admin_invites` and `admin_config` unreadable); `e2e/login.spec.ts`, `e2e/shell.spec.ts` (no session goes to login; aal1 held at the code step, RPC refuses; wrong code stays, right code opens) | Pass (local). Real Google, wrong-domain refusal and no-TOTP denial on staging: **manual, not done** |
| AUTH-10 | A phone-login user, or a Google user without the second factor, is never an admin, in every `admin_*` function | `admin_identity.test.sql` (loop over every admin function for phone+aal2, role+phone+aal2, Google aal1); `e2e/shell.spec.ts` (AUTH-10 no-access pages) | Pass (local) |
| ADM-01 | Only ops and super-admin read the review queue and applications; others refused | `admin_salon_review.test.sql`; `e2e/queue.spec.ts` (ADM-01 list, support redirected); `e2e/shell.spec.ts` (nav by role, finance no-access) | Pass (local) |
| ADM-02 | Customer search and opening a record are logged; no query text in the log; ops by last four only | `admin_search.test.sql` (13 `customer_searched` rows, none with query text; `customer_opened` with reason); `e2e/search.spec.ts` | Pass (local) |
| ADM-10 | Audit log cannot be updated, deleted or truncated by any role (owner, service role, super-admin); hash chain detects tampering; concurrent writers keep one chain; only super-admin reads | `audit_chain.test.sql`, `audit_chain_race.test.sql`; `e2e/audit.spec.ts` (no edit or delete control, direct update refused, banner, non-super roles refused) | Pass (local) |
| ADM-14 | Every proof link is logged, lasts 5 minutes (300 s), needs a fresh code, rate-limited (30 an hour), only while pending | `admin_salon_review.test.sql`; `handler.test.ts` (Edge Function); `e2e/queue.spec.ts` (one link, 300 s, one audit row per open) | Pass (local) |
| ADM-15 | Suspend and unsuspend need ops or super-admin, fresh code and a reason; support and finance refused; suspended salon hidden publicly | `admin_salon_review.test.sql`; `e2e/queue.spec.ts` (suspend hides, unsuspend restores) | Pass (local) |
| DA-12 | Admins read no walk-in names or numbers and cannot find a walk-in; admin selects zero `walk_ins` and `bookings` rows; other salons' data refused | `admin_search.test.sql` (DA-12 lines); `e2e/search.spec.ts` (walk-in cannot be found) | Pass (local) |
| DA-03 | Phones masked in lists, search, detail and audit rows; reveal needs a reason of 10+ characters, a fresh code and support or super-admin; 50 a day, 51st blocked and logged | `admin_search.test.sql`; `e2e/search.spec.ts` (no full phone in page or any response; reveal not kept in URL or storage; daily limit message; ops and finance refused) | Pass (local) |
| ONB-09 | Proofs are not readable through Storage by anyone but the owner; ops reach them only through the logged link | `onboarding.test.sql` / `media_assets.test.sql` (ONB-09 lines: manager and ops refused on Storage); `admin_salon_review.test.sql` | Pass (local) |
| ONB-10, ONB-11 | Approve and reject: one wins on a race; the outbox gets `approval_done` / `needs_fix`; reject needs a reason in the UI | `admin_salon_review_race.test.sql`; `e2e/queue.spec.ts` | Pass (local) |
| Step-up | Approve, reject, reveal, customer record, proof link, suspend and unsuspend refuse a stale second factor (`needs_stepup` / "step-up required"); window follows `admin_stepup_minutes` | `admin_identity.test.sql` (fresh true, stale false, follows setting); `admin_search.test.sql`; `admin_salon_review.test.sql`; `review_stepup.test.sql` | Pass (local). Approve and reject now require step-up (`needs_stepup`, migration 65) |
| Roles | At most 2 super-admins; last cannot be removed; no self role change; reasons mandatory | `admin_identity.test.sql` | Pass (local) |
| Headers | Security headers on every page, `noindex` | `e2e/login.spec.ts` (headers and noindex) | Pass (local) |
| Accessibility | axe zero serious or critical (A11Y-03) at 1366 x 768 on login, shell, queue, search, audit | each e2e spec | Pass (local) |
| TE-06 | First-load JS 150 KB gzip or less per route; documents 50 KB or less | `e2e/queue.spec.ts` size test; about 70 KB measured | Pass (local) |
| SEC-12 | No service key in the admin build or env files | `.env.example` lists public values only; Edge Function holds the key | **Not run as a build-output scan for this release.** Run the grep on the `.next` output before staging |
| Secret scan | No secrets in git | CI secret scan | Not re-run for this docs-only commit; run in CI |

## Not yet verified (needs staging)

1. **Real Google sign-in**, including refusal of a personal gmail.com account and of an uninvited company account.
2. **Real TOTP on hosted Supabase**: enrol, verify, reach `aal2`.
3. **Before User Created hook on hosted Auth.** Request and reply shape match the official docs (https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook, read 14 Dec 2026), but it has not run live. Unknown: what the user sees after a refused Google redirect.
4. **`amr` claim on hosted tokens** (https://supabase.com/docs/guides/auth/auth-mfa): shape matches the docs; not proven that a token refresh keeps the TOTP timestamp, which the 15-minute rule depends on.
5. **Proof link host on hosted**: the signed link is on the Supabase host and the admin page's image rule allows only that host; confirm the image loads from the staging address.
6. **Hosted proof storage**: private bucket refuses direct admin reads; only the Edge Function link works.
7. **Step-up on hosted**: stale code refused, fresh code accepted, in the real browser flow.
8. **Session length**: 8-hour time-box needs the Pro plan; unverified, and impossible on the Free plan.
9. **Edge Function deployed with JWT verification on**, and a call without a session returns 401.
10. **Vault secrets and scheduled jobs** present on each hosted project.
11. SEC-12 build-output scan and secret scan for this release.
