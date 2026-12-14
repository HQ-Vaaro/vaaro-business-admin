# Admin panel setup: staging, then production (Slice 1 go-live)

**Outcome:** after this guide, a founder can sign in to the Vaaro admin with Google plus an authenticator code and approve a salon application. Do everything on **staging first**, run the checks at the end, then repeat on **production**.

Who does this: a founder with owner access to the Supabase project, the Google Cloud project and the Vercel team. About 90 minutes for staging. Nothing in this guide goes into git: never paste a real secret, key, email or client id into the repo, a chat or a ticket. The placeholders used below are `[GOOGLE_CLIENT_ID]`, `[GOOGLE_CLIENT_SECRET]`, `[FOUNDER_EMAIL]`, `[ADMIN_DOMAIN]` (the allowed email domain, for example the company Workspace domain), `[ADMIN_SITE_URL]`, `[PROJECT_REF]`, `[AUDIT_IP_SALT]`.

> **Before staging: verification debt (read first).**
> Two parts of the admin sign-in were written from memory by the builder, not from a live test on hosted Supabase. They were checked against the official docs on 14 Dec 2026 (see "What the docs say" below) and match, but **neither has run on a real hosted project yet**. Treat the first staging sign-in as the real test, and do not go to production until the checks in section 11 pass on staging.
> 1. The **Before User Created hook** (`public.hook_admin_signup_gate`): its request and reply shape.
> 2. The **`amr` claim** (the list of sign-in methods in the session token) that the "fresh authenticator code" rule reads.
> If either behaves differently on hosted Auth, the visible symptom is: nobody can sign up (hook), or every risky action asks for a code again and again (amr). Both fail closed (safe), not open.

## What the docs say (checked 14 Dec 2026)

| Topic | Official page | What it says | Our code |
|---|---|---|---|
| Before User Created hook, input | https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook | Input is `{ "metadata": {...,"ip_address"}, "user": { "email", "phone", "app_metadata": { "provider", "providers" }, "user_metadata", ... } }`; `provider` is `email` or the OAuth provider name | Reads `event.user.app_metadata.provider` and `event.user.email`: **matches** |
| Hook, allow | same | `{}` with HTTP 200 (or 204) allows | Returns `{}`: **matches** |
| Hook, reject | same | `{ "error": { "http_code": <4xx>, "message": "..." } }` | Returns `http_code` 403 and a fixed message: **matches** |
| Hook, grants | same | `grant execute ... to supabase_auth_admin; revoke ... from authenticated, anon, public` | Migration 53 does exactly this: **matches** |
| MFA, `amr` | https://supabase.com/docs/guides/auth/auth-mfa | `amr` is an array of `{ "method": "totp", "timestamp": <unix seconds> }`, newest first; `aal` is `aal1` or `aal2` | `stepup_until()` takes the newest `totp` timestamp and adds `admin_stepup_minutes`: **matches** |
| Where hooks are set | https://supabase.com/docs/guides/auth/auth-hooks | Dashboard: Authentication, Hooks. Before User Created and Send SMS are available on Free and Pro | as planned |
| Session time-box | https://supabase.com/docs/guides/auth/sessions | "Only available on Pro Plans and up", under Auth settings, Sessions; applied at the next refresh, so the real limit is the time-box plus the token lifetime | see section 8 |

Not confirmed by the docs (so checked on staging): the sign-up refusal text shown to the user after a Google redirect; whether a token refresh keeps the original TOTP timestamp in `amr` (we expect it to, so the fresh-code window ends after 15 minutes even if the token refreshes); the dashboard wording for registering a Postgres hook (the docs page does not describe it).

## 0. Never use `supabase config push` for hosted settings

The local file `tech/backend/supabase/config.jsonc` in the main `vaaro` repository already turns on TOTP and the Send SMS hook for the **local** stack only. Do **not** run `supabase config push` against staging or production: it would overwrite hosted Auth settings (hooks, SMS provider, rate limits) with local values. All hosted Auth settings below are set by hand in the dashboard.

## 1. Google sign-in

1. Google Cloud Console, APIs and Services, Credentials, **Create OAuth client ID**, type **Web application**.
2. Authorised redirect URI: `https://[PROJECT_REF].supabase.co/auth/v1/callback` (the same URL is shown in Supabase under Authentication, Providers, Google).
3. Supabase, Authentication, Providers, **Google**: enable, paste `[GOOGLE_CLIENT_ID]` and `[GOOGLE_CLIENT_SECRET]`. The secret goes in this one dashboard field and nowhere else.
4. Authentication, URL Configuration: set Site URL to `[ADMIN_SITE_URL]` for the admin project only if no other app depends on it, and add `[ADMIN_SITE_URL]/**` to **Redirect URLs**. Staging: the Vercel preview address. Production: `https://admin.vaaro.in` (founder question 1; default stands until you say otherwise).
5. Turn **off** email sign-up, email/password sign-in and manual identity linking. Customers and partners use phone only; the hook (section 3) is the second lock.

Take a screenshot of the Providers page (with the secret hidden) and of the Redirect URLs list for the release record.

## 2. Second factor (TOTP)

Authentication, Multi-Factor: enable **TOTP** with both **Enroll** and **Verify** on. A session reaches the higher trust level (`aal2`) only after a code is entered. Risky actions (approve, reject, phone reveal, customer record, proof link, suspend, unsuspend, role and invite changes) also need a code entered within the last `admin_stepup_minutes` (default 15).

## 3. Sign-up gate hook and Send SMS hook

Authentication, Hooks:

1. **Before User Created**: type Postgres function, schema `public`, function `hook_admin_signup_gate`. It refuses a Google sign-up unless the email is on the allowed domain **and** a super-admin invited it. Phone sign-ups pass. Google's `hd` hint is not relied on.
2. **Send SMS**: leave as it is. It already points to the `send-otp` Edge Function for customer and partner login codes. Do not touch it.

## 4. Database settings (SQL editor)

Open Supabase, SQL Editor, and run each statement once, replacing the placeholders. These tables are not reachable from the app; only the SQL editor (owner) can write them.

```sql
-- Which email domain may sign up as admin. Until this row exists every Google sign-up is refused (safe default).
insert into public.admin_config (key, value) values ('allowed_domain', '[ADMIN_DOMAIN]');

-- Secret salt so the audit log stores a hashed IP, never the raw address. Use a long random value;
-- keep a copy only in the founders' password manager. Without it, no IP is stored at all.
insert into public.admin_config (key, value) values ('audit_ip_salt', '[AUDIT_IP_SALT]');
```

Changing the allowed domain later is one statement: `update public.admin_config set value = '[ADMIN_DOMAIN]' where key = 'allowed_domain';`

Do not change `[AUDIT_IP_SALT]` after go-live: new rows would hash differently, and the same address would no longer match old rows.

## 5. First super-admin (SQL editor, once, by a founder)

```sql
insert into public.admin_invites (email, role) values ('[FOUNDER_EMAIL]', 'super_admin');
```

The founder then signs in with Google and enrols TOTP; the invite is claimed automatically. Repeat once for the second founder (the limit is 2 super-admins, enforced by the database). Other staff are invited the same way for now (change `'super_admin'` to `'ops'`, `'support'` or `'finance'`; the email must be on `[ADMIN_DOMAIN]`). The app has no invite screen in Slice 1. Never put this statement or a real address in git or seed.

## 6. Hosted migrations (if not already applied)

From `tech/` in the main `vaaro` repository, with the CLI logged in by a human:

```bash
pnpm dlx supabase db push --workdir backend --remote=[PROJECT_REF] --dry-run   # lists what would be applied
pnpm dlx supabase db push --workdir backend --remote=[PROJECT_REF]             # applies migrations 53 to 56 and earlier ones missing
```

The CLI asks for the database password and a confirmation; a human types both. Do not push from a script.

## 7. Deploy the proof link function

```bash
cd tech
pnpm dlx supabase functions deploy admin-proof-link --workdir backend --remote=[PROJECT_REF]
```

The CLI asks a human to confirm. **JWT verification stays ON** (do not pass `--no-verify-jwt`); `config.jsonc` sets `verify_jwt: true` for this function. The function needs no secret from you: the platform supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to hosted functions. After deploying, open Edge Functions, `admin-proof-link`, and confirm "Verify JWT" shows on.

## 8. Session length (needs Supabase Pro)

Authentication, Sessions (Auth settings): set **Time-box user sessions** to 8 hours. **This setting exists only on the Pro plan.** On the Free plan the admin session cannot be capped at 8 hours; staging may run without it (founder question 13), production must not. The limit applies at the next token refresh, so the real maximum is 8 hours plus the token lifetime.

## 9. Vault secrets for the scheduled jobs (SQL editor)

The scheduled jobs (expire requests, send WhatsApp messages, purge deleted media) read two Vault secrets. The audit chain check does not need them (it runs inside the database). Without the secrets the jobs simply do nothing, so check they exist:

```sql
select name from vault.decrypted_secrets where name in ('project_url', 'service_role_key');  -- expect 2 rows
```

If a row is missing, create it (values typed in the SQL editor only, never saved in a file):

```sql
select vault.create_secret('https://[PROJECT_REF].supabase.co', 'project_url');
select vault.create_secret('[SERVICE_ROLE_KEY]', 'service_role_key');
```

The service role key is read in Project Settings, API, and never leaves the dashboard.

## 10. Admin website on Vercel

1. In Vercel choose Add New, Project, import `HQ-Vaaro/vaaro-business-admin`. Framework: Next.js (detected). **Root Directory: leave empty (repository root).** Do not turn on "Include source files outside of the Root Directory". Production branch: `main`; every other branch gets a preview address.
2. Environment variables, only these three: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN` (a sign-in hint only; the database decides). **No service role key and no Google secret here.**
3. Set the variables for **Preview** (staging Supabase values) and **Production** (production values) separately. Staging: use the Vercel preview address as `[ADMIN_SITE_URL]`. Production: `admin.vaaro.in`.
4. Optional extra gate (Cloudflare Access): not set up for the pilot unless you decide otherwise (founder question 2).

## 11. Checks after setup (run on staging, record the result)

| # | Check | Expected |
|---|---|---|
| 1 | Sign in with a personal gmail.com account | Refused. Under Authentication, Users no new row appears |
| 2 | Sign in with an allowed-domain account that has no invite | Refused, no user row |
| 3 | Founder signs in with Google | Asked to enrol TOTP, then lands in the admin; `select public.admin_me();` as that user (SQL editor, "run as user") shows `super_admin` |
| 4 | Sign out, sign in again | Asked for a code before anything opens |
| 5 | Open a salon application proof | A link opens the image; it stops working after 5 minutes; an audit row `proof_link_issued` exists |
| 6 | Wait over 15 minutes, then click Show proof (or Reveal phone) | Asked for a fresh code first |
| 7 | Approve a staging test salon | Salon becomes approved; audit row exists |
| 8 | Audit page | Banner says "Chain intact" |
| 9 | Phone-login test user (customer app) tries the admin address | Refused |
| 10 | Session length | Signed out after 8 hours (Pro only); record the plan |
| 11 | Edge Function | `admin-proof-link` shows JWT verification on; a call without a session returns 401 |

The lead ticks the box in `status/tracker.md` after the founder confirms checks 1 to 9. Report anything that differs from "Expected" to Encircle before going further; see the release record in `tech/releases/admin/0.1.0/security-check-results.md` for what is still unverified.

## 12. Production

Repeat sections 1 to 11 against the production project, with its own Google OAuth redirect URI, its own `[AUDIT_IP_SALT]`, and Pro-plan session time-boxing on. Run `scripts/hosted-auth-check.mjs` as the existing phone-login checks require. Do not reuse staging secrets.
