# vaaro-business-admin: instructions for every agent

Admin panel for Vaaro (salon walk-in and booking platform, tier-2 Gujarat), built by Encircle Technologies. It lives in its own repository (rule TE-18). The rule book, specs, plans and the database live in `HQ-Vaaro/vaaro`; read `RULEBOOK.md` there before any product, copy or data work. A decision by the founders goes through `/rule` in that repository first, then comes here.

- Never hard-code a value a ⚙ rule covers; read it from Admin settings and cite the ID (`// rule: ADM-05`). Tests name rule IDs in their titles.
- All database calls go through `src/admin-client.ts`. A link in the nav is never the control; the database refuses what a role may not do.
- No service role key or any other secret in this app or in Git (SEC-12). Use placeholders like `[API_KEY]`. Only `NEXT_PUBLIC_*` values, set in Amplify (`aws amplifygen3 var upload`).
- Database types are pinned (`docs/CONTRACT.md`). Do not edit migrations here; ask for a change in `vaaro`.
- Admin text is English. Flags only through `featureFlag("key")` with an entry in `feature-flags.json` (TE-11).
- Performance: first-load JS per page stays under 150 KB gzip. Accessibility: keyboard use, text labels not colour alone, axe zero serious at 1366x768.
- Commit style: conventional (`feat(admin): …`). Never push to `main`; open a pull request.
