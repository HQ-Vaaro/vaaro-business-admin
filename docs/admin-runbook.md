# Admin runbook: daily routine and when something goes wrong

**Outcome:** every salon application gets a decision within **one working day** (rule PR-06), with a reason the salon can act on, and nothing sensitive is seen or shown without a record.

Who reads this: the two founders and anyone Encircle invites as ops, support or finance.

## What each role does

| Role | Does | Cannot do |
|---|---|---|
| **super_admin** (the two founders, never more than 2) | Everything in Slice 1: approve or reject, suspend, read the audit log, re-open a proof after a decision (with a reason). Creates, deactivates and resets admin accounts on the **Admins** screen | Change their own role; remove the last super-admin |
| **ops** | Review queue, approve, reject, suspend and unsuspend salons, find salons, find a customer by the last four phone digits only | Reveal phone numbers, read the audit log, open customer records |
| **support** | Find customers and salons, open a customer record (reason needed), reveal a phone number (reason needed, 50 a day) | Approve, reject or suspend salons, open proofs, read the audit log |
| **finance** | Shadow-fee analytics (a later slice) | Anything with customer data; sees none of the screens above |

During the pilot the founders hold super_admin, and whoever approves salons holds ops. Create support or finance accounts only when someone does that job. Admin access is reviewed every quarter, and removed the same day someone leaves.

## Daily approval routine (about 15 minutes, twice a day)

1. Sign in with your email and password, then enter the authenticator code. Open **Approval queue**.
2. Start with rows marked **Overdue** (waiting more than one working day; Sunday is not counted) and **Resubmitted**.
3. Open a salon. Read the application: type, area, address, chairs, services and opening hours.
4. Check the shop-front photo, then press **Show proof** for each document. Each press makes a 5-minute link and is written to the audit log. "Viewed" in the log means a link was made, not that you looked. If the page asks for a code, enter it (a code is needed again after 15 minutes).
5. Check: the name and address on the proof match the application; the document is readable; the shop-front photo shows a real shop (home-based salons are marked **Home-based** and are allowed).
6. Call the owner on the number shown if anything is unclear. Opening the page is logged.
7. Decide.
   - **Approve:** the salon can go live and the owner gets a WhatsApp message.
   - **Reject:** a reason is required and the owner sees it. Write what to fix, for example "The proof document is not readable. Please upload a clearer copy." The chips only fill the box; edit the text. Nothing is sent until you confirm. The owner can fix the application and send it again, and you will see it under **Resubmitted**.
8. If someone else decided at the same moment, you will see "already reviewed". Nothing is lost: the first decision stands.
9. Press **Open the next waiting salon** until the queue is empty.

Good reasons name one thing to fix. Avoid "not valid" or "rejected"; the owner cannot act on them.

**Suspend** a live salon only for abuse or a serious complaint, with a reason. Customers with bookings are told once and the bookings stay; no new requests are taken. **Unsuspend** returns it to its earlier state. (Which WhatsApp wording is used for suspension is still a founder decision, so phone the salon yourself.)

## If a proof will not open

1. Try **Show proof** again. If it asks for a code, enter one and retry.
2. "Files can be opened only while the application is pending": the salon was already decided. A super-admin can re-check with a reason.
3. "Removed after 30 days": the file was deleted on schedule (30 days after the decision). It cannot be recovered. Ask the owner to upload again if needed.
4. "Too many links": there is a limit of 30 links per admin per hour. Wait and retry.
5. "This file cannot be shown here" or a blank image: the link may have expired (5 minutes). Hide the proof and show it again.
6. Still failing: tell Encircle with the time and the salon name. Do not ask anyone to send a proof by WhatsApp or email instead; proofs stay inside the admin.

## If a phone number was revealed by mistake

1. Close the page. The number is shown only on that page and disappears when you leave it. Do not copy, screenshot or write it down.
2. Tell a super-admin the same day. Every reveal is already in the audit log with your name, the time and your reason, and it counts towards your 50 a day. Filter the audit log by **Phone reveals this week** to find it.
3. The super-admin records what happened (who, when, which customer, whether the number left the screen) in the incident notes. If the number was shared outside Vaaro, follow the data-incident steps in `tech/docs/specs/security-and-dpdp.md` and tell Encircle at once.
4. A reveal cannot be undone. Do not try to remove the log row; the log cannot be edited, and an attempt shows as a break in the chain.

## If someone is locked out of the authenticator (TOTP)

1. The person tells a super-admin and proves who they are by phone or in person.
2. **Default recovery:** a super-admin with Supabase dashboard access opens Authentication, Users, selects the person's account and removes their enrolled authenticator (factor). The person signs in with their password and enrols a new one. Their role and history are untouched.
3. **If both super-admins are locked out:** the same steps, done by a founder with dashboard access, for each account. Supabase keeps its own log of this; write the date and reason in the incident notes.
4. Both founders must keep their Supabase dashboard access. Check this every quarter.
5. Change a super-admin's authenticator only after you are sure who is asking; a lock-out request is a common way to attack an admin account.

## Admin accounts (Super Admin only, rule TE-19)

There is no sign-up and no "forgot password" email. Only a Super Admin creates, resets or deactivates accounts, on **Admins**. Each action asks for a reason and a fresh authenticator code and is written to the audit log.

1. **Create:** enter the email and role, give the reason, confirm. A **temporary password** appears once with a Copy button. Hand it over **in person or by phone call, never by chat or email**. Close the box only when it has been passed on: it cannot be shown again (reload or close and it is gone). If it is lost, use **Reset password**.
2. **First sign-in of the new person:** email and temporary password, then the authenticator QR code, then they must choose their own password (12+ characters, letters and digits). They see only the pages their role allows.
3. **Forgot password:** the person tells a Super Admin, who checks who is asking (phone or in person), then uses **Reset password**. The old password stops working, the person is signed out and gets a new temporary password to change at once. The authenticator stays; if that is lost too, see the section above.
4. **Someone leaves, or an account is misused:** **Deactivate** the same day. Access stops on their next request. **Reactivate** brings the account back with its old password.
5. **Wrong role:** **Change role** (it takes effect at once). You cannot change or deactivate your own account; ask the other Super Admin.
6. **Limits:** at most 2 Super Admins, and the last active one cannot be removed. There is a limit on how many accounts or resets a Super Admin can make per hour; wait and retry.
7. Anyone can change their own password with **Change password** in the top bar.
8. Never write a temporary password in a ticket, chat or note. A leaked one is handled by **Reset password** at once.

## If the audit chain banner shows broken

The Audit page shows "Chain intact" or, in red text, "Chain broken at row N". The same check also runs every night at 03:15 IST.

1. Do not panic and do not try to fix it in the database.
2. Take a screenshot with the row number and the time.
3. Reload once. A broken result that appears once and clears is unlikely; a repeated one is real.
4. Tell the other super-admin and Encircle immediately. Treat it as a possible security incident: rows after N cannot be trusted until Encircle has compared them with a backup.
5. Meanwhile, do not approve or reveal anything that is not urgent. Review admin accounts for anyone who should not be there.

Known limit: deleting only the newest rows leaves no break. This is accepted for the pilot.

## Other things to know

- Times on every screen are Indian time (IST).
- Phone numbers are masked everywhere except after a logged reveal. Walk-in customers of salons are never visible to admins.
- The admin screens are English only, built for 1366 x 768 desktop screens. There is no phone layout.
