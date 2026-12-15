# Built Admin screens against the approved design (round 2)

Design source: `business/design/apps/admin/*.dc.html` in the main repo (21 screens). The files need the `x-dc` runtime (`support.js`), which is not in the repo, so they were pre-rendered to plain HTML with a small script (template tags expanded for the sidebar, animations off). Design charts that are data-driven show empty, and the logo image (`/_blob/6e7c50dd…`) is missing from the design folder.
Side-by-side images (left design, right built, 1440 px, built with seeded rows): `docs/design-compare/`.

Compared at 1440 px: Dashboard, Queue (approvals), Review (salon application), Salons, Booking, Audit, Settings, Login. Not compared yet for lack of time: Salon, Customers, Customer, Bookings, Ratings, Reports, Privacy, Team/Roles, Revenue, Catalogue, Questions (built screens were captured at 1440 and 390 px in the scratch folder). The design is a fixed 1440 px layout, so the 390 px comparison is built-only (PR 5 made the built 390 px layout).

## Fixed in this PR

| Difference | Root cause | Fix and test |
|---|---|---|
| Signed-in name, role, environment chip, 2FA chip and Sign out sit below the fold (Sign out at y = 1255 on a 768 px screen; also off-screen at 1440x900) | The whole sidebar scrolled as one box, and the nav (17 links at 40 px) is taller than the screen | The menu list scrolls on its own and the signed-in block is pinned to the bottom (`.side-body`, `.side-foot`). `e2e/visual.spec.ts` "design Sidebar" (red before, green after) |
| Audit log and Dashboard "Recent activity" show raw database names (`booking_opened`, `admin_deactivated`, `salon_review_opened`) | The plain-words map in `src/strings/audit.ts` lacked 23 actions the database writes, and the dashboard did not use the map at all | Added the labels, dashboard uses `actionWords`. `src/audit/labels.test.ts` |

## Differences found and not fixed

Intentional (rule book or earlier decision wins):
- **Text and target sizes:** nav 14 px / 40 px tall (design 13 px / 38 px), body copy 14-15 px (design 13-14 px), 44 px targets on touch. PR 5 made text larger for sharpness and the founder's report; A11Y-03 needs the targets.
- **English only (PR-19):** the design's Gujarati/Hindi rows in the WhatsApp template editor are shown through the Templates screen, not as an admin UI language.
- **Settings:** built edits one rule at a time with reason and fresh authenticator code (PR-20 step-up, ADM settings rules), design shows inline inputs and one Save changes. Built groups by area and adds History and Launch value.
- **Team and roles:** built has an Admins screen (TE-19) with invite, role change, reset and deactivate; design's Roles matrix has no built page.
- **Sign-in:** built is email + password, then authenticator code (TE-19), as designed in the rule book.

Need data or a feature the database or backend does not give yet (listed, not built):
- Top bar: global search box with `/` key, notification bell, avatar. Built shows "All times IST" and the city chip. (Search exists as the Salons and Customers filters.)
- Sidebar count badges (7 / 3 / 2) next to Salon approvals, Ratings and Privacy requests; "Design" badge on Open questions.
- Dashboard: icon tiles on the four number cards and on the attention rows, change-since-last-week chips, a second line under each attention row, avatars with initials in Recent activity, chart bars for the second series; built title "Hello, <first name>" versus design "Good morning, …" (needs the time of day in IST).
- Queue: status tabs (Waiting / Asked for more / Rejected / Approved), the target banner, avatar tiles, "Shop proof" and status columns, per-row Review buttons.
- Salons: area and status filters, Bookings 30 d, Rating and No-show columns. Built is a search form that lists results after search.
- Review: both photos side by side, proof preview with zoom, a checklist before approving, canned reject reasons with the Gujarati message editor, Suspend panel on the same page. Built has a plainer sequence of cards.
- Booking: page title with number (#4821) and breadcrumb, result chip, shadow fee line. Built titles with the id and adds a Back link.
- Audit: dropdown filters (Everyone / Everything / Last 7 days) and Download CSV. Built has Actor ID, action, target type and date filters, chain check, no CSV.
- Not compared visually (no side-by-side done): Salon, Customers, Customer, Bookings, Ratings, Reports, Privacy, Revenue, Catalogue, Questions. In the built nav, cities are a separate page from the services catalogue (design joins them as "Services and cities"), and no Roles matrix page exists.

Need an asset from the designer:
- Brand logo in the sidebar and login (`/_blob/6e7c50dd…` and the Login panel logo are not in the design folder; the built menu shows the text "Vaaro Admin").
- Login screen: dark brand panel with three promises on the left, "Staging" chip. Built is a single card. This is a layout-only change once the logo is supplied.

## Capture notes
- Error state: no `error.tsx` or `loading.tsx` exists in `app/`. A server-side failure shows the framework's default error page (English, unstyled, no menu), and slow pages show nothing until ready. Not fixed here; suggested as one small follow-up (`app/(admin)/error.tsx` and `loading.tsx` using existing tokens). Browser-side request blocking does not reach server-side fetches, so the error page could not be provoked from Playwright without breaking the local database.
- The `/settings` capture at 1440 px landed on the sign-in page once (the local stack was under load and the session lookup timed out); the Settings pair uses the capture from the earlier run, with no seeded rows.
