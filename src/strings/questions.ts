// The 12 open founder questions from the approved design. Nothing here is decided; answer-dependent behaviour stays behind capability checks.
export const questions: { group: string; items: { q: string; body: string }[] }[] = [
  { group: "Roles", items: [
    { q: "Super Admin, Admin and Staff versus the four roles", body: "We built super_admin, ops, support and finance. Super Admin is super_admin, Admin is ops plus finance, Staff is support. Should “Admin” be one role that does both, or keep ops and finance apart?" },
    { q: "Who may read the audit log and edit rules", body: "Today only a super admin can. Should Admin (ops) read the audit log or edit message wording?" } ] },
  { group: "Salons", items: [
    { q: "Do admins only review, or also edit salon data?", body: "Admins can approve, reject, ask for more and suspend. They cannot edit a salon’s name, services or prices. Do you want that, for example to fix a typo for a salon owner?" },
    { q: "Which shop proofs do we accept?", body: "The rule book says Gumasta, GST, Udyam or a utility bill. Also a rent agreement or shop-tax receipt? How old may a proof be? Aadhaar stays out (DA-16)." },
    { q: "What happens to a salon after rejection?", body: "It can fix and resubmit. Should there be a limit, for example 3 tries, before a call from the field team?" } ] },
  { group: "Customers", items: [
    { q: "Customer limits (PR-16)", body: "Limit or close only for fake or abusive bookings, harassment or misuse of codes. Who decides, one admin or two? How long does a limit last before it is looked at again?" },
    { q: "Phone reveals", body: "Support can reveal a number with a reason, 50 a day. Is 50 right? Should a super admin be told when someone reveals more than 20 in a day?" } ] },
  { group: "Reports and privacy", items: [
    { q: "Which reports and exports?", body: "A first set was drawn: funnel, bookings by area, top services, ratings. What do you want weekly? CSV downloads, and of what?" },
    { q: "Privacy request deadlines", body: "Grievances are answered within 7 days (DA-17). What is the deadline for export and erasure requests? We need a number to show on the screen." } ] },
  { group: "Money, after the pilot", items: [
    { q: "Do you want fees or payments after the pilot?", body: "Fees and revenue is a preview only. Which model should it help decide between: app bookings only, or every booking? Payments in Vaaro at all, or does the salon always collect?" },
    { q: "Who should see fee numbers?", body: "Today finance and super admin. Should the pretend ₹15 also appear on the dashboard for everyone?" } ] },
  { group: "Services and language", items: [
    { q: "Can admins add services?", body: "The eight common services are fixed in the apps. Should admins add a service or change names without an app release? Gujarati and Hindi names are drafts: who checks them?" } ] },
];
export const assumptions = [
  "Gujarati and Hindi texts are drafts for a native speaker to check.",
  "The role matrix follows the database as built. Gaps are listed in the questions above.",
  "Screens are plain on purpose, so the admin panel stays under its 150 KB budget (TE-06).",
  "No fees, payments or offers anywhere except the clearly marked preview (FE-01).",
];
