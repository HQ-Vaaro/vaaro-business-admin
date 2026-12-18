# Tasks: Admin panel v2 (001-admin-v2)

Test first (TE-20): each task starts with a failing test.

## M1 Design system + shell
- [ ] T1 Token test (`src/ui/tokens.test.ts`) against HANDOFF §2, then tokens in `app/globals.css`.
- [ ] T2 Fonts: Poppins 400/600 only, Hind removed; test the layout loads two weights.
- [ ] T3 Nav model: design groups and labels, Rewards behind `rewards_enabled` (FE-10), unit test per role.
- [ ] T4 Sidebar + top bar + tear line + title ink tab; e2e computed styles at 1440 and the 88 px rail at 1024.
- [ ] T5 Offline banner (A-095); e2e with `context.setOffline(true)`.
- [ ] T6 Update visual baselines, axe at 1366 and 1024, bundle check.

## M2 Sign in (A-001..A-009)
- [ ] T7 Brand panel (ticket) + card layout for `/login` and `/mfa`.
- [ ] T8 A-001/A-002 login form, one error for any failure.
- [ ] T9 A-003/A-004 one-field code (autocomplete one-time-code), steps indicator, Back.
- [ ] T10 A-008 locked out on 429 (N-02 TODO), recovery link (N-01 TODO).
- [ ] T11 A-009 signed out page with return to `next`.

## M3..M7
See `plan.md` milestones; tasks are written when each milestone starts.
