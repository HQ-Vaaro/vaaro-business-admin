// A-024..A-029 review of a waiting salon (approved Admin v2 design). English only.

/** Text the review screen renders on the server (kept out of the browser bundle, TE-06). */
const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a.join(""));

export const reviewPage = {
  nextFree: "Review next free",
  pending: "Pending",
  sent: (when: string, again: boolean) => `Sent ${when} · ${again ? "sent again after a rejection" : "first time"}`,
  position: (i: number, n: number) => `${i} of ${n} in the queue${i === 1 ? ", the oldest" : ""}`,
  previous: "Previous",
  next: "Next salon",
  documents: "Documents",
  linksExpire: "Private links expire in 5 minutes",
  frontPhoto: "Shop-front photo",
  proof: (type: string) => `Shop proof: ${type}`,
  noFront: "No shop-front photo was uploaded.",
  wrote: "What the owner wrote",
  fields: { name: "Salon name", type: "Type", address: "Address", hours: "Hours", team: "Team" },
  typeLong: { barber: "Men (barber)", parlour: "Women (parlour)", unisex: "Unisex" } as Record<string, string>,
  team: (chairs: number, staff: number) => `${chairs} chair${chairs === 1 ? "" : "s"} · ${staff} stylist${staff === 1 ? "" : "s"}`,
  services: (n: number) => `Services (${n})`,
  service: (price: string, min: number) => `${price} · ${min} min`,
  owner: "Owner",
  ownerRole: "Owner",
  doneApproved: (name: string) => `Approved. ${name} is live and the owner is told on WhatsApp.`,
  doneRejected: (name: string) => `Rejected. The owner of ${name} is told what to fix and can send the profile again.`,
  // dialog and panel text rendered on the server and passed as props (TE-06: not in the browser bundle)
  audited: "Each view is written to the audit log with your name.", // rule: DA-19
  stepUpOk: (until: string) => ` Your step-up is valid until ${until}, so no code is asked now.`,
  stepUpAsk: " You will be asked for your authenticator code.",
  rejectTitle: (name: string) => `Reject ${name}`,
  rejectBody: "Pick what the owner can fix. They get the approved wording on WhatsApp and in the app, in their language, and can send the profile again.",
  reasons: "Reasons (pick one or more)",
  areas: { front_photo: "Shop-front photo", proof: "Shop proof", profile: "Profile" } as Record<string, string>,
  langs: [["gu", "Gujarati"], ["en", "English"], ["hi", "Hindi"]] as [string, string][],
  previewLabel: "What the owner reads, in their language",
  previewEmpty: "Pick a reason to see the message.",
  previewTabs: "Message language",
  previewNote: "The reasons go into the approved needs_fix message in the owner's language, so it is always in one language.",
  templateStatus: (approved: string[], waiting: string[]) => waiting.length
    ? ` Template status: ${waiting.join(", ")} not approved yet, so the message waits until all three are.`
    : ` Template status: ${list(approved)} are approved.`,
  // shortcut: copied from vaaro packages/i18n wa.needs_fix (gu/en/hi); keep in step if that wording changes.
  needsFix: { gu: "મંજૂરી પહેલાં એક વસ્તુ સુધારવી છે: {reason}.", en: "One thing to fix before we approve: {reason}.", hi: "मंज़ूरी से पहले एक बात ठीक करनी है: {reason}।" } as Record<string, string>,
  staffNote: "Note for the team (optional)",
  staffNoteHelp: "Staff only, kept in the audit log. The owner never sees it.",
  noteTitle: "Note for the other reviewer",
  notePlaceholder: "Optional. Staff only.",
  noteSave: "Save note",
  noteSaved: "Note saved.",
  noteBy: (name: string, at: string) => `Note from ${name}, ${at}`,
  anotherReviewer: "Another reviewer",
  lockedTitle: (name: string, at: string) => `${name} is reviewing this salon (opened ${at})`,
  lockedBody: "Approve and Reject stay off while someone else has it open, so two people never decide the same salon. You can read everything and tick your own checks.",
  tookTitle: (name: string) => `You took over this review from ${name}`,
  tookBody: (name: string) => `${name} sees it on their next action and the take-over is in the audit log. Only you can decide this salon now.`,
  tookNote: (name: string) => `You took over this review from ${name}. It is in the audit log.`,
  takeOverSpec: (name: string) => ({
    title: `Take over from ${name}?`,
    body: `${name} has this salon open. After you take over, only you can decide it; they see it on their next action. The take-over and your reason go to the audit log.`,
    confirm: "Take over",
  }),
  takeOverHint: "Say why, for example: it is overdue and the other reviewer is away today.",
  lockedBar: (name: string) => `Approve and Reject are off while ${name} has this open.`,
  approveTitle: (name: string) => `Approve ${name}?`,
  approveBody: "This makes the salon live straight away and tells the owner on WhatsApp. It cannot be taken back; you can only suspend it later.", // rule: PR-06
  approveAudit: "All 4 required checks are done. Your name and the time are written to the audit log.",
};

/** A-024, A-026, A-028, A-029: text the review desk renders in the browser. */
export const review = {
  takeOver: "Take over",
  zoomIn: "Zoom in", zoomOut: "Zoom out", rotate: "Rotate", openFull: "Open full size",
  showNumber: "Show number",
  hideNumber: "Hide number",
  call: (name: string) => `Call ${name}`,
  checklist: "Checklist",
  required: (done: number, of: number) => `${done} of ${of} required`,
  checks: [
    "Shop-front photo shows the salon name and a real shop",
    "Proof is readable and shows the same name or address",
    "Area and type match the photos",
    "Services and prices look sensible for Rajkot",
  ],
  optionalCheck: "Phone number reached on a quick call (optional)",
  optionalShort: "Phone number reached on a quick call",
  optionalNotDone: "Optional, not done",
  waiting: "waiting",
  takeOverToDecide: "Take over to decide",
  left: (n: number) => `${n} required check${n === 1 ? "" : "s"} left`,
  reject: "Reject with reason",
  approve: "Approve and go live",
  back: "Back to review",
  approveNext: "Approve and open next",
  sendReject: "Send rejection",
  cancel: "Cancel",
  working: "Working…",
};
