# vaaro-business-admin

The Vaaro Admin panel: approval queue, search, audit log, privacy requests, settings, templates, cities and the feature-flag list. A Next.js app that talks to the same Supabase project as the customer and partner apps. Sign-in is email, password and an authenticator code (rule TE-19); there is no public sign-up and only a Super Admin creates accounts.

Owned by Encircle Technologies for Vaaro. Rule TE-18 (in the main repository's rule book) sets this repository up on its own.

## Run it

```bash
pnpm install
cp .env.example .env.local   # fill in the two public values; never a service key (SEC-12)
pnpm dev                     # http://localhost:3200
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm flags`, `pnpm contract`, `pnpm build`. Browser tests: see [docs/CONTRACT.md](docs/CONTRACT.md).

## Where things are

| Path | What |
|---|---|
| `app/` | Pages (Next.js app router), one folder per screen |
| `src/admin-client.ts` | Typed wrappers for every database call; the only place that calls `rpc` |
| `src/<screen>/`, `src/strings/` | Screen logic and English text |
| `src/db/database.types.ts`, `db-contract.json` | Pinned database types and the version they came from |
| `e2e/` | Playwright browser tests |
| `docs/` | Setup guide, runbook, database contract |
| `releases/` | Release notes and security check results |

## Deploying on AWS Amplify (free Basic plan)

Hosting is AWS Amplify, app `vaaro-admin`, region ap-south-1, profile `vaaro`. Deploy with `scripts/amplify-deploy.sh [preview|production]`; it builds locally and uploads the build, so no Amplify build minutes are used. Set the two public environment variables with `aws amplifygen3 var upload`. Step by step, rollback and limits: [docs/admin-setup.md](docs/admin-setup.md) section 7 and `tech/docs/features/110-aws-migration/amplify-hosting-runbook.md` in the main repository. First Super Admin: `tech/docs/admin-bootstrap.md` in the main repository.

## Working rules

Branch from `main` (`feat/…`, `fix/…`), open a pull request, keep `main` deployable. The local `pre-push` hook (enabled by `pnpm install`) scans for secrets and runs the fast checks, and refuses pushes to `main`. See `CLAUDE.md`.
