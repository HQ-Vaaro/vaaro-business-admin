// Salons (A-033..A-040) text, built on the server and passed to client parts as props (TE-06). English only.
const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

export const salonsList = {
  title: "Salons",
  sub: (k: number, more: boolean) => (k === 0 ? "No salons match" : `${more ? "First " : ""}${n(k, "salon")}`),
  loading: "Loading salons…",
  tabs: { all: "All", live: "Live", flagged: "Flagged", suspended: "Suspended", waiting: "Waiting", needs_fix: "Needs fix" },
  tabsLabel: "Show",
  search: "Search salon, owner or area",
  searchButton: "Search",
  type: "Type",
  anyType: "Any type",
  area: "Area",
  anyArea: "Any area",
  areaHint: "To filter by area, pick one in the list",
  cols: { salon: "Salon and owner", area: "Area", type: "Type", status: "Status", rating: "Rating", d28: "28 days", today: "Today", last: "Last active" },
  noOwner: "No owner on file",
  noRating: "No ratings",
  flagged: "Flagged",
  never: "Never",
  more: "Next 25 salons",
  emptyTitle: "No salons match",
  emptyBody: "Try another tab, or clear the search and filters.",
  clear: "Clear search and filters",
  errorTitle: "Salons did not load",
  errorBody: "Check your connection and try again. Nothing was changed.",
  retry: "Try again",
};

const LANG: Record<string, string> = { gu: "Gujarati", en: "English", hi: "Hindi" };
export const reasonLabels: Record<string, string> = { // rule: PR-21 closed list (migration 125)
  abuse: "Customers reported abuse", fake_bookings: "Fake bookings", safety: "A safety problem", other: "Something else (explain in the note)",
};

export const salonDetail = {
  back: "Salons",
  sub: (since: string | null, owner: string | null, id: string) =>
    [since ? `Live since ${since}` : null, owner ? `owner ${owner}` : "owner on file", `ID ${id.slice(0, 4)}-${id.slice(4, 8)}`].filter(Boolean).join(" · "),
  figs: {
    bookings: "Bookings, 28 days", bookingsSub: (m: number, o: number, w: number) => `marketplace ${m} · own channel ${o} · walk-in and phone ${w}`,
    rating: "Rating", ratingSub: (count: number, flagged: boolean) => `${n(count, "rating")} · ${flagged ? "flagged for review" : "not flagged"}`,
    noRating: "None yet",
    today: "Today", todaySub: (booked: number, walkIn: number) => `${booked} booked · ${walkIn} walk-in`, todaySuspended: "suspended, no new requests",
    last: "Last active", lastSub: "last staff sign-in", never: "Never",
    approval: "Approval", approvalSub: (by: string | null) => (by ? `by ${by}` : "reviewer not recorded"), noApproval: "Not recorded",
  },
  tabs: { overview: "Overview", bookings: "Bookings", ratings: "Ratings", media: "Media", team: "Team", activity: "Activity" },
  tabsLabel: "Salon sections",
  profile: "Profile",
  rows: { address: "Address", phone: "Business phone", hours: "Hours", services: "Services", team: "Team", auto: "Auto-accept", joins: "Joins from the app", owner: "Owner phone" },
  none: "Not given",
  services: (k: number, from: string | null) => (k === 0 ? "None yet" : `${k}${from ? ` · from ${from}` : ""}`),
  autoAccept: (on: boolean) => (on ? "On" : "Off (the owner chose this)"),
  joins: (k: number) => (k > 0 ? `On · ${n(k, "join")} in 28 days` : "None in 28 days"),
  ownerRole: (role: string) => (role === "owner" ? "Owner" : role === "reception" ? "reception" : role),
  bookings: "Bookings", all: "All", noBookings: "No bookings yet.",
  bookingStatus: { requested: "Requested", accepted: "Confirmed", arrived: "Arrived", done: "Done", no_show: "No-show", cancelled: "Cancelled", declined: "Declined", expired: "Expired", rerouted: "Moved" } as Record<string, string>,
  ratings: "Recent ratings", noRatings: "No ratings yet.",
  media: "Media", mediaSub: (photos: number, logo: boolean, front: boolean) =>
    [front ? "shop-front" : null, logo ? "logo" : null, n(photos, "photo")].filter(Boolean).join(", "),
  noMedia: "No photos yet.",
  activity: "Activity", noActivity: "Nothing recorded yet.",
  actions: {
    salon_approved: "Reviewed and approved", salon_rejected: "Sent back to fix", salon_suspended: "Suspended", salon_unsuspended: "Reinstated",
    owner_phone_revealed: "Phone number shown", proof_viewed: "Proof viewed", review_taken_over: "Review taken over",
  } as Record<string, string>,
  activityBy: (by: string | null, at: string, reason: string | null) => [by ?? "Vaaro", at].join(" · ") + (reason ? ` · reason: ${reason}` : ""),
  suspendedTitle: (at: string, by: string | null) => `Suspended ${at}${by ? ` by ${by}` : ""}`,
  suspendedBody: (o: { reason: string | null; code: string | null; kept: number; messaged: number; waiting: number }) =>
    [
      `Reason (staff only): ${o.code ? (reasonLabels[o.code] ?? o.code).toLowerCase() : "not chosen from the list"}${o.reason ? `. ${o.reason}` : ""}`,
      `${n(o.kept, "upcoming booking")} ${o.kept === 1 ? "was" : "were"} kept.`,
      `${n(o.messaged, "customer")} got one WhatsApp message.`,
      o.waiting > 0 ? `${n(o.waiting, "message")} ${o.waiting === 1 ? "is" : "are"} waiting for Meta approval: ops phone the salon.` : null,
      "The owner sees only that the salon is suspended and the Vaaro support contact.",
    ].filter(Boolean).join(" "),
};

/** Suspend dialog (A-038 / A-039) and reinstate. */
export const suspendText = {
  open: "Suspend salon",
  title: (name: string) => `Suspend ${name}`,
  body: "New requests stop. Bookings already made stay. The owner is never told why.",
  reason: "Reason (staff only, required)",
  reasons: reasonLabels,
  note: "Note for the audit log (required)",
  notePlaceholder: "What happened, in a sentence or two. Never sent to the owner or customers.",
  noteHint: "Saved in the audit log. The owner never sees it.",
  loading: "Counting who will be told…",
  previewFailed: "Could not count who will be told. You can still suspend.",
  who: (k: number) => (k === 0 ? "No customer has an upcoming booking to tell" : `${n(k, "customer")} will get one WhatsApp message`),
  langs: LANG,
  count: (k: number) => n(k, "customer"),
  approved: "Approved",
  waiting: "Waiting for Meta",
  sent: "Sent at once",
  notSent: "Not sent: ops phone the salon",
  warnTitle: (lang: string) => `${lang} wording is not approved yet`,
  warnBody: (lang: string) => `${lang} suspension message is waiting for Meta approval: ops phone the salon.`,
  code: "Authenticator code (needed to suspend)",
  codePlaceholder: "6-digit code",
  codeHint: "A code at most 15 minutes old. You are not asked again for 15 minutes.", // rule: PR-20 admin_stepup_minutes
  wrongCode: "That code did not work. Check your authenticator app and try again.",
  cancel: "Cancel",
  notReady: "Pick a reason, add a note and enter your code",
  confirm: "Suspend salon",
  working: "Suspending…",
  reinstate: "Reinstate salon",
  reinstateTitle: (name: string) => `Reinstate ${name}`,
  reinstateBody: "The salon returns to the state it was in before the suspension and can take requests again.",
  reinstateHint: "The reason is saved in the audit log.",
};
