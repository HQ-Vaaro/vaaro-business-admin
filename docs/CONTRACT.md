# Database contract with the main repository

This app and the customer and partner apps share one Supabase project. The database (migrations, functions, tests) is owned by `HQ-Vaaro/vaaro`; this repository only calls it.

- `src/db/database.types.ts` is a **pinned copy** of the generated types. `db-contract.json` records the `vaaro` commit and last migration it was generated from.
- `pnpm contract` (also in CI and the pre-push hook) fails if the contract file is missing or malformed, or if `src/admin-client.ts` calls a database function that is not in the pinned types. A changed signature is caught by `pnpm typecheck`.

## After a database change in `vaaro`

1. In `vaaro/tech`: start the local stack, then `pnpm dlx supabase gen types typescript --local --workdir backend > packages/api/src/database.types.ts` (the lead does this there).
2. Here: `pnpm sync-types ../vaaro` (path to your `vaaro` checkout).
3. `pnpm typecheck && pnpm test && pnpm contract`, fix the wrappers in `src/admin-client.ts`, commit `chore(db): sync types to migration <number>`.

## Rule for `vaaro`

A migration that changes or removes an `admin_*` function, a row of `admin_permissions`, or the `audit_log`, `settings*`, `dpdp_requests`, `whatsapp_templates`, `cities` or `areas` tables needs a matching pull request here, opened in the same week. Do not deploy a `vaaro` migration to production before the matching admin version is deployed.

## Browser tests

`E2E_STACK=1 pnpm e2e` needs the local database stack of the main repository. Locally: start it from `vaaro/tech`, export its secrets (`set -a; . backend/supabase/.env; set +a`), set `VAARO_BACKEND_DIR=<path to vaaro>/tech/backend` (default: `../vaaro/tech/backend`). In CI the `e2e` job checks out `vaaro` at the pinned commit using the read-only deploy key stored as the secret `VAARO_READ_KEY`.

## Reporting functions (migration 20261212000062)

Read-only, security definer, no personal data, demo salons excluded. `p_days` 1 to 90, `p_city` null means all cities. Errors: `42501` not allowed, `22023` days out of range.

| Function | Who | Used by |
|---|---|---|
| `admin_dashboard_stats(p_city, p_days)` returns jsonb (`days[]`, `salons_live`, `salons_goal`, `applications_waiting`, `oldest_application_hours`, `no_shows`, `no_show_rate` as a fraction, `queue_joins`) | all four roles | Dashboard |
| `admin_report_funnel`, `admin_report_by_area`, `admin_report_top_services(p_limit)` | all four roles | Reports |
| `admin_fee_preview(p_days, p_city)` returns 10 rows (model × source, `amount_paise`) | finance and super admin only | Fees and revenue (FE-01 preview; nothing is charged) |

The wrappers are in `src/admin-client.ts`; `dashboardStats` returns a typed shape because the generated type is plain `Json`.
