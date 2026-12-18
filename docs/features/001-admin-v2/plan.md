# Plan: Admin panel v2 (001-admin-v2)

Spec: `spec.md`. Backend gaps: `BACKEND-NEEDS.md`. Design source: `HQ-Vaaro/vaaro` `design/v2-redesign` → `business/design/apps/v2/admin/hero/project/` and `admin/HANDOFF.md`.

## Approach
- Plain CSS (TE-06). `app/globals.css` gets the HANDOFF §2 tokens as CSS variables and a small component layer (`.btn`, `.pill`, `.field`, `.otp`, `.tbl`, `.dlg`, `.tear`, `.ticket`). React components in `src/ui/` render that markup; no CSS-in-JS, no icon library (inline SVG paths from `lib.js` / `lib-admin-shell.js`).
- Poppins 400 + 600 only via `next/font` (self-hosted); weight 500 dropped. Hind Vadodara 400 kept, not preloaded, for Gujarati rows only.
- Logo: the mark (ring + V) as inline SVG from the design; the wordmark is typeset "vaaro" (blocked on input: wordmark SVG, HANDOFF §7).
- Visual checks: Playwright screenshots at 1440x900 and 1024x768 per built screen, kept as baselines in `e2e/visual.spec.ts-snapshots`; PR description shows them beside the design PNG (`docs/design-compare/`). A pixel diff against the design is not possible (seeded data differs from STORY data); computed-style tests check the measurable parts.

## Screen map

| No. | Id | Route | Kind | Backend |
|---|---|---|---|---|
| A-001 | Main | `/login` | restyle | none |
| A-002 | LoginError | `/login` (error state) | restyle | none |
| A-003 | Totp | `/mfa` | restyle | none |
| A-004 | TotpError | `/mfa` (error state) | restyle | recovery link: N-01 |
| A-008 | LockedOut | `/mfa` (locked state) | new state | N-02 (429 fallback now), recovery N-01 |
| A-009 | SessionExpired | `/login?expired=1` + return to `next` | new state | none |
| A-011 | Dashboard | `/` | restyle | N-03 (today: `admin_dashboard_stats` partial) |
| A-012 | DashboardChartTable | `/` (table view) | new state | N-03 |
| A-014 | DashboardEmpty | `/` (no salons) | new state | N-03 |
| A-095 | OfflineBanner | all pages | new | none (browser online/offline) |
| A-018 | ApprovalQueue | `/queue` | restyle | lock column N-07 |
| A-019..A-021 | queue loading / empty / error | `/queue` | restyle | none |
| A-024 | ReviewSalon (locked) | `/queue` review panel (`/queue?salon=`) | restyle + lock state | N-07 (needs /rule) |
| A-026 | ReviewReady | same | restyle | none |
| A-028 | RejectDialogReady | dialog | restyle | none |
| A-029 | ApproveConfirm | dialog | restyle | none |
| A-033 | SalonsLoading | `/salons` | restyle | none |
| A-036 | SalonDetail | `/salons/[id]` | restyle | N-10 |
| A-037 | StepUpDialog | shared dialog | restyle | none |
| A-038/039 | SuspendDialog(+Ready) | `/salons/[id]` dialog | restyle | N-11 (count) |
| A-040 | SuspendedState | `/salons/[id]` | restyle | N-10 |
| A-049 | Bookings | `/bookings` | restyle | N-04 |
| A-054/055/092 | empty / error / skeleton | `/bookings` | restyle | none |
| A-050 | BookingDetail | `/bookings/[id]` | restyle | N-06 resend |
| A-051/053 | BookingCancelDialog(+Ready) | `/bookings/[id]` dialog | new | N-05 |
| A-052 | BookingDetailCancelled | `/bookings/[id]` | new state | N-05 |
| A-069 | AuditLog | `/audit` | restyle | N-09 |
| A-070 | AuditEntry | `/audit` side panel | new | N-09 |
| A-096 | EmptyFiltered | shared empty | new | none |
| A-043 | Settings | `/settings` | restyle | none (rule_id exists) |
| A-044 | SettingChange | `/settings` dialog | restyle | none |
| A-045 | SettingHistory | `/settings/[key]` | restyle | none |

Nav (design → route): Overview: Dashboard `/`, Reports `/reports`. Review and trust: Salon approvals `/queue`, Ratings `/ratings`. Marketplace: Salons `/salons`, Customers `/customers`, Bookings `/bookings`, Shadow ledger `/revenue`, Catalogue `/catalogue`, Rewards (only if `rewards_enabled`, FE-10; no page). Platform: Team `/admins`, Audit log `/audit`, Privacy `/privacy`, Settings `/settings`. "Roles" has no page in this repo (role table lives in Team) and is left out until designed. Routes with no design slot (`/cities`, `/templates`, `/flags`, `/questions`) stay, listed under Platform after Settings in the same item style, so no route is lost.

## Milestones (one PR each, into `main`, not merged by this session)
1. **M1 Design system + shell**: tokens, fonts, component CSS, sidebar (role nav, rail ≤1100 px), top bar (search box opening the existing search, step-up chip, role chip, bell), tear line, title ink tab, offline banner (A-095). Every existing page picks it up.
2. **M2 Sign in** A-001..A-009.
3. **M3 Dashboard** A-011, A-012, A-014.
4. **M4 Approvals** A-018..A-029 (lock state behind N-07).
5. **M5 Salons** A-033..A-040 + shared step-up dialog A-037.
6. **M6 Bookings** A-049..A-055, A-092 (cancel behind N-05).
7. **M7 Audit + Settings** A-069, A-070, A-096, A-043..A-045.

## Risks
- First-load JS: the shell must stay server-rendered; only the menu toggle, search and dialogs are client components.
- 1024 layout comes from the `RESP` rules in `lib-admin-shell.js` (rail 88 px, single-column grids); we follow those rules.
