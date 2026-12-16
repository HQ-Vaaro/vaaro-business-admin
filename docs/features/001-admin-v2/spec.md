# Feature spec: Admin panel v2 (approved redesign)   (001-admin-v2)

Status: approved (design) · clarified (build) · **Approved design (TE-21):** all 38 Admin key screens, artifact "Admin hero flows" https://claude.ai/artifact/D1db818uqtHLrZ2zcFfx5h, files `business/design/apps/v2/admin/hero/project/*.dc.html` on `HQ-Vaaro/vaaro` branch `design/v2-redesign` (commit `76ad2b8`, handoff `admin/HANDOFF.md`), approved by the founder 16 Dec 2026. Source of the approval: RULEBOOK TE-21 on `feat/phase-1a` (commit `c029c7f`): "Admin v2 approved (founder, 16 Dec 2026): all 38 Admin key screens … are approved; the build follows them exactly, and every future Admin feature uses the same design language". · Apps: Admin (this repo) + Backend (main repo, see `BACKEND-NEEDS.md`) · Rules: TE-19, TE-20, TE-21, TE-06, PR-06, PR-19..PR-26, DA-03, DA-06, DA-18, DA-19, BK-01, BK-09, BK-25, FE-01, FE-10 · Design: `admin/HANDOFF.md`, `system/lib.js`, `system/lib-admin-shell.js`

Note: `APPROVALS.md` on `design/v2-redesign` still marks only A-001..A-009 approved; TE-21 says all 38. The rule book wins; the lead is asked to update `APPROVALS.md`.

## Why (outcome in plain words)
Ops and the founders run the pilot from this panel 8 hours a day. The approved redesign makes the work they do most (approve salons, fix a booking, suspend a salon, change a rule) faster to find and safer to do, and gives the panel the Vaaro look (the ticket: ink stub, dashed tear line with notches). The build must match the approved screens exactly and keep that design language for every page that has no screen yet.

## Users and scenarios (priority order; each can be built and tested alone)
1. **Shell.** Given a signed-in admin, every page shows the 232 px white sidebar (groups Overview, Review and trust, Marketplace, Platform; only the modules the role may open), the top bar (search, step-up chip, role chip, bell), the dashed tear line with side notches under the top bar, and an ink tab beside the page title. Below 1100 px the sidebar is an 88 px icon rail with visible short labels.
2. **Sign in (A-001..A-009).** An admin signs in with email and password (A-001), sees one message for any failure (A-002), enters a 6-digit authenticator code in one field (A-003), sees a wrong-code message (A-004), is shown the locked-out page with the way back (A-008) and, when the session ends, a signed-out page that returns them to the page they were on (A-009).
3. **Dashboard (A-011, A-012, A-014, A-095).** Waiting-for-review ticket, "Also needs you" list, four KPIs (PR-24), active-salons chart with a table view, onboarding and marketplace funnels; launch-day empty view; offline banner with writes paused.
4. **Salon approvals (A-018..A-029).** Queue with filters, overdue first, loading, empty, error; review page with 4 checks, Approve only when all 4 are ticked, reject with a reason from a closed list, approve confirm. Another reviewer's open review switches decisions off (A-024) with "Take over" (needs a rule, see BACKEND-NEEDS N-07).
5. **Salons (A-033..A-040).** Loading, salon detail with tabs, step-up dialog, suspend (empty and ready), suspended view.
6. **Bookings (A-049..A-055, A-092).** List with filters and keyboard cursor, empty, error, skeleton; detail (phone masked, visit code never shown); cancel for the customer (BK-25) and the cancelled view.
7. **Audit log (A-069, A-070, A-096).** Expandable rows with before and after, side panel, empty after filters.
8. **Settings (A-043..A-045).** Rows with rule IDs, one edit dialog (value, reason, code), history.

## Requirements
- FR-1 Tokens, type and shape exactly as the approved screens and `HANDOFF.md` §2 (where they differ, the screens win: page titles are 20 px in every screen, HANDOFF says 24) (colours, Poppins 400/600 only, 24/19/16/14/13/12 scale, radii 8/10/12/6, control heights). Self-hosted Poppins 400/600 via `next/font` (no runtime Google call). Hind Vadodara stays only for the Gujarati text in catalogue and WhatsApp template rows (400, not preloaded).
- FR-2 Shell per scenario 1. Nav groups and labels from the design; role visibility from the database capabilities (`visibleNav`), never from the link alone.
- FR-3 Every route keeps working. Routes with no approved screen (`/cities`, `/templates`, `/flags`, `/questions`, `/reports`, `/customers`, `/ratings`, `/privacy`, `/admins`, `/catalogue`, `/revenue`) get the shell, tokens and components only (TE-21 "same design language"); their content layout is not redesigned in this feature.
- FR-4 Status is never colour alone: every pill has an icon and a word (WCAG 1.4.1).
- FR-5 Values that are ⚙ rules are read from Admin settings and cite the rule: step-up window 15 min (`admin_stepup_minutes`, PR-20); approval target 1 working day, Sundays off, due soon at 18 h (PR-06, PR-23); private link life 5 min (TE-17); rating flag 10 ratings / 2.5 (PR-22); export 1 per day (DA-19); rewards off (`rewards_enabled`, FE-10). Sample values from `STORY.md` never appear in the UI.
- FR-6 Keyboard: visible 2 px ring (`0 0 0 2px #fff, 0 0 0 4px #111`); Esc closes dialogs; Ctrl K opens the command menu (navigation only). J/K/Enter on tables work only while the table has focus and can be turned off in Preferences (WCAG 2.1.4: a single-key shortcut is allowed when it is active only on focus and can be turned off). No irreversible action has a single-key shortcut.
- FR-7 Rewards nav item (FE-10) shows only when `rewards_enabled` is on; no Rewards page is built (not among the 38).
- FR-8 Every data screen has loading (skeleton, same columns), empty, error and offline states in the design's form.
- FR-9 Screens blocked on backend are built with their real states; the data call sits behind `// TODO(BACKEND-NEEDS N-xx)` and the page shows the design's own "not available yet" state, never fake data.

## Out of scope
New Rewards, Team, Roles pages; dark theme; the 77 non-hero Admin screens in `admin/project/` (not approved for build); migrations (main repo).

## Acceptance criteria
- AC-1 (FR-1): unit test reads the token file and checks every value against HANDOFF §2; e2e computed-style checks (sidebar 232 px, button 36 px, title 24 px/600, body 14 px, ink #111111, cream #F6F5F2).
- AC-2 (FR-2): e2e per role (seeded super_admin, ops) checks visible nav items; at 1024 px the rail is 88 px and labels are visible.
- AC-3 (FR-1..FR-8): Playwright screenshots at 1440 and 1024 per built screen, committed as baselines, and shown side by side with the design PNG in each PR.
- AC-4: axe zero serious at 1366x768 and 1024 on every built screen (CLAUDE.md).
- AC-5 (TE-06): first-load JS per route ≤150 KB gzip (`next build` output checked in CI script).
- AC-6 (FR-5): tests named with the rule ID assert the value comes from settings.
- AC-7 (FR-6): e2e: J moves the cursor only when the table has focus; with the preference off J does nothing.

## Open questions
- [NEEDS CLARIFICATION] Review lock, Take over and "Review next free" (A-018, A-024, A-026) are an open proposal (d) without a rule. Recommended: `/rule` it as designed; until then the UI shows the lock banner only when the backend reports a lock (N-07), and the buttons are hidden.
- [NEEDS CLARIFICATION] Locked out (A-008): Supabase Auth rate-limits wrong TOTP codes but has no "account locked" state. Recommended: show A-008 when MFA verify is refused with a rate-limit error (429) until N-02 exists.

## Privacy, security, languages, performance notes
English only (PR-19). Phones masked; reveal needs a reason and a fresh code and is audited (DA-03, PR-20). Visit code never shown. No secret in the app (SEC-12). Plain CSS, no CSS-in-JS or icon library (TE-06): icons are inline SVG paths from the design set.
