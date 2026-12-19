# Admin panel setup: staging, then production

**Outcome:** after this guide, a founder can sign in to the Vaaro admin with email, password and an authenticator code, and create accounts for the team. Do everything on **staging first**, run the checks at the end, then repeat on **production**.

Who does this: a founder with owner access to the Supabase project and the AWS account. Nothing in this guide goes into git: never paste a real secret, key, password or personal email into the repo, a chat or a ticket. Placeholders used below: `[SUPABASE_URL]`, `[SUPABASE_ANON_KEY]`, `[PROJECT_REF]`, `[AUDIT_IP_SALT]`, `[ADMIN_SITE_URL]`.

Rule TE-19: sign-in is **email + password + authenticator code**. There is no Google sign-in and no public registration. Only a Super Admin creates accounts. The very first Super Admin is created once by a founder in the Supabase dashboard.

## 0. Never use `supabase config push` for hosted settings

The local file `tech/backend/supabase/config.jsonc` in the main `vaaro` repository already holds the local Auth settings. Do **not** run `supabase config push` against staging or production: it would overwrite hosted Auth settings (hooks, SMS provider, rate limits) with local values. Hosted Auth settings are set by hand in the dashboard.

## 1. First Super Admin and hosted Auth settings

Follow **`tech/docs/admin-bootstrap.md`** in the main `vaaro` repository (HQ-Vaaro/vaaro). In short:

1. In the SQL editor, create one invite for the first Super Admin address (`vaaroindia@gmail.com`). This is the only account ever created by hand.
2. Authentication, Providers: **Email sign-up off** (phone sign-up stays on); **Google off**. Turn on **TOTP** (enrol and verify).
3. Authentication, Hooks: enable **Before User Created** with `public.hook_admin_signup_gate` (phone passes; an email passes only with an unclaimed invite for that exact address). Leave the **Send SMS** hook as it is.
4. Authentication, Password security: minimum length 12, letters and digits.
5. Authentication, Users: **Add user** for the first Super Admin with Auto Confirm and a password the founder chooses and keeps private.
6. Sign in at the admin site, change the password when asked, scan the QR code, enter the code. Then **Admins** lists the account. Create every other account from that screen.

Never write the first password anywhere. If anything differs from what the bootstrap page says, stop and tell Encircle.

## 2. Hosted migrations (if not already applied)

From `tech/` in the main `vaaro` repository, with the CLI logged in by a human:

```bash
pnpm dlx supabase db push --workdir backend --remote=[PROJECT_REF] --dry-run   # lists what would be applied
pnpm dlx supabase db push --workdir backend --remote=[PROJECT_REF]             # applies every migration not yet on the project, up to 67 (admin password accounts)
```

The CLI asks for the database password and a confirmation; a human types both. Do not push from a script.


## 3. Deploy the Edge Functions

```bash
cd tech
pnpm dlx supabase functions deploy admin-proof-link --workdir backend --remote=[PROJECT_REF]
```

The CLI asks a human to confirm. **JWT verification stays ON** (do not pass `--no-verify-jwt`); `config.jsonc` sets `verify_jwt: true` for this function. The function needs no secret from you: the platform supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to hosted functions. After deploying, open Edge Functions, `admin-proof-link`, and confirm "Verify JWT" shows on.


Also deploy the two account functions (TE-19), with JWT verification ON as well:

```bash
pnpm dlx supabase functions deploy admin-create-user admin-reset-password --workdir backend --remote=[PROJECT_REF]
```

They use the platform-supplied service key inside the function only. The temporary password is returned to the Super Admin's browser and is never logged or stored.


## 4. Session length (needs Supabase Pro)

Authentication, Sessions (Auth settings): set **Time-box user sessions** to 8 hours. **This setting exists only on the Pro plan.** On the Free plan the admin session cannot be capped at 8 hours; staging may run without it (founder question 13), production must not. The limit applies at the next token refresh, so the real maximum is 8 hours plus the token lifetime.


## 5. Database settings (SQL editor)

The audit log hashes IP addresses with a secret salt; without it no IP is stored at all. Run once, replacing the placeholder. The table is not reachable from the app.

```sql
insert into public.admin_config (key, value) values ('audit_ip_salt', '[AUDIT_IP_SALT]');
```

Use a long random value, keep a copy only in the founders' password manager and never change it after go-live.

## 6. Vault secrets for the scheduled jobs (SQL editor)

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


## 7. Admin website on AWS Amplify (free Basic plan)

Stay on the **Basic** plan: do not switch plans, do not add a payment method or budget for Amplify, and do not create IAM users or access keys. Basic has two environments only: `preview` (staging Supabase) and `production`.

1. Sign in: `aws sso login --profile vaaro` (region `ap-south-1`; the founder approves in the browser).
2. The app already exists (`vaaro-admin`, see `amplify.jsonc`). On a new account run `aws amplifygen3 create --name vaaro-admin --profile vaaro --region ap-south-1` first.
3. Environment variables, **only these two public values** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`), from a local file that is not in git: `aws amplifygen3 var upload [FILE] --secrets "" --env preview` (and `--env production` with the production values). **No service role key and no other secret here.**
4. Deploy: `scripts/amplify-deploy.sh preview` (staging). `scripts/amplify-deploy.sh production` only after the founders say yes. The script builds in a scratch copy with a flat `node_modules` (the Amplify Next.js adapter cannot package `proxy.ts` from pnpm's symlinked layout; the script also adds the adapter there, so `package.json` and the lockfile stay unchanged) and uploads with `--prebuilt`.
5. Roll back: `aws amplifygen3 rollback --env preview` (or `--env production`); it takes 5 to 10 seconds and rebuilds nothing.
6. Production address: `admin.vaaro.app` (DNS at Cloudflare, DNS only, see the runbook in the main repository). Optional extra gate (Cloudflare Access): not set up for the pilot unless you decide otherwise.
7. Cookies on the CDN (TE-19, PR #20): the session cookies are `Secure` (HTTPS only), `SameSite=Lax`, and the sign-in redirects are `Cache-Control: no-store`. Check once on the Amplify address after a deploy: sign in, then look at the cookie flags in the browser's developer tools and confirm that a signed-in page is never served from cache (`x-cache: Miss from cloudfront`, `Cache-Control: no-store`).
8. Free-plan limits that matter: 1 million CDN requests and 100 GB transfer a month (Amplify stops serving the site when passed, and serves again next month), 5 vCPU-hours of compute shared with every build in the account (server-side compute pauses when passed), one deployment at a time. Check usage in the Amplify console, Amplify plan, Usage.

## 8. Checks after setup (run on staging, record the result)

| # | Check | Expected |
|---|---|---|
| 1 | Open the admin site and look for "Sign up", "Register", "Forgot password" or Google | None exist |
| 2 | Sign in with a wrong password, then with an unknown email | The same message both times: "Email or password is incorrect." |
| 3 | First Super Admin signs in | Asked to scan the QR code and enter a code, then to choose a new password; **Admins** lists them as active Super Admin |
| 4 | Sign out, sign in again | Password, then a code, before anything opens |
| 5 | Create an ops account from **Admins** | A temporary password shows once with the warning; after reload it is gone |
| 6 | The new person signs in | Forced to change the password, enrols an authenticator, sees only the pages ops may use |
| 7 | Deactivate that person | Their next request is refused |
| 8 | Open a salon application proof | A link opens the image; it stops working after 5 minutes; an audit row `proof_link_issued` exists |
| 9 | Wait over 15 minutes, then Show proof or create an account | Asked for a fresh code first |
| 10 | Audit page | Banner says "Chain intact" |
| 11 | Phone-login test user (customer app) tries the admin address | Refused |
| 12 | Session length | Signed out after 8 hours (Pro only); record the plan |
| 13 | Edge Functions | `admin-proof-link`, `admin-create-user`, `admin-reset-password` show JWT verification on; a call without a session returns 401 |

The lead ticks the box in `status/tracker.md` after the founder confirms the checks. Report anything that differs from "Expected" to Encircle before going further; see `releases/0.1.0/security-check-results.md` for what is still unverified.

## 9. Production

Repeat sections 1 to 8 against the production project, with its own `[AUDIT_IP_SALT]` and Pro-plan session time-boxing on. Do not reuse staging secrets or passwords.
