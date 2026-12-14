// Approval queue and salon detail (Task 7). English only (plan Question 4 default).
import type { AdminErrorCode } from "../admin-client";

export const queue = {
  title: "Approval queue",
  empty: "No applications are waiting.",
  refresh: "Refresh",
  refreshHelp: "The list refreshes when you return to this window. There is no automatic polling.",
  next: "Next 25",
  cols: { salon: "Salon", type: "Type", area: "Area", owner: "Owner", waiting: "Waiting" },
  overdue: "Overdue",
  resubmitted: "Resubmitted",
  homeBased: "Home-based",
  types: { barber: "Men", parlour: "Women", unisex: "Unisex" } as Record<string, string>, // rule: PR-17
  waitingFormat: (hours: number) => {
    const total = Math.max(0, Math.round(hours));
    const d = Math.floor(total / 24);
    return d > 0 ? `${d} d ${total % 24} h` : `${total} h`;
  },
};

export const detail = {
  back: "Back to queue",
  summary: "Application",
  fields: { type: "Type", area: "Area", address: "Address", chairs: "Chairs", whatsapp: "Salon WhatsApp", submitted: "Submitted", status: "Status", home: "Home-based" },
  yes: "Yes",
  no: "No",
  none: "Not given",
  owner: "Owner",
  ownerPhone: "Phone",
  call: "Call",
  callLabel: (name: string) => `Call ${name}`,
  services: "Services",
  svc: { name: "Service", duration: "Minutes", price: "Price" },
  hours: "Opening hours",
  days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  history: "Earlier rejections",
  historyRow: (at: string, reason: string | null) => `${at}: ${reason ?? "No reason recorded"}`,
  photos: "Shop-front photo",
  noPhoto: "No shop-front photo uploaded.",
  proofs: "Shop proof",
  noProofs: "No proof uploaded.",
  proofHelp: "Showing a proof issues a 5-minute link and is written to the audit log. \"Viewed\" means a link was issued.",
  showProof: "Show proof",
  hideProof: "Hide proof",
  showProofFor: (t: string) => `Show proof: ${t}`,
  hideProofFor: (t: string) => `Hide proof: ${t}`,
  linkValid: "Link valid for 5 minutes",
  removed: "Removed after 30 days",
  proofAlt: (t: string) => `Shop proof (${t})`,
  proofFallback: "This file cannot be shown here.",
  proofTypes: { gumasta: "Gumasta", gst: "GST", udyam: "Udyam", utility_bill: "Utility bill" } as Record<string, string>,
  proofUploaded: (at: string) => `uploaded ${at}`,
};

export const decide = {
  title: "Decision",
  approve: "Approve",
  reject: "Reject",
  suspend: "Suspend",
  unsuspend: "Unsuspend",
  cancel: "Cancel",
  approveTitle: "Approve this salon?",
  approveBody: "The salon can go live and the owner is told by WhatsApp.",
  approveConfirm: "Yes, approve",
  rejectTitle: "Reject this application",
  rejectBody: "The salon owner will see this reason and can fix the application and send it again.",
  rejectConfirm: "Reject application",
  suspendTitle: "Suspend this salon",
  suspendBody: "The salon disappears from booking pages. Customers with bookings are told once; the bookings stay.",
  suspendConfirm: "Suspend salon",
  unsuspendTitle: "Unsuspend this salon",
  unsuspendBody: "The salon returns to the state it was in before the suspension.",
  unsuspendConfirm: "Unsuspend salon",
  reasonLabel: "Reason",
  rejectHint: "Write a reason the salon can fix, for example what to upload again. The chips below only fill the box; edit the text before you reject. Nothing is sent automatically.",
  internalHint: "The reason is saved in the audit log.",
  chips: ["The shop-front photo is not clear. Please upload a new one.", "The proof document is not readable. Please upload a clearer copy.", "The name or address on the proof does not match the application."],
  reasonRequired: "A reason is required.",
  working: "Working…",
  doneApproved: "Approved. The salon can now go live.",
  doneRejected: "Rejected. The owner can fix the application and send it again.",
  doneSuspended: "Suspended.",
  doneUnsuspended: "Unsuspended.",
  nextWaiting: "Open the next waiting salon",
  nothingWaiting: "No other applications are waiting.",
  backToQueue: "Back to the queue",
  alreadyReviewed: "This application was already reviewed. The page has been reloaded.",
};

/** Plain-language text for every AdminError code (never the raw database message). */
export const errors: Record<AdminErrorCode, string> = {
  not_allowed: "Your role cannot do this.",
  needs_stepup: "A fresh authenticator code is needed. Please try again.",
  already_reviewed: decide.alreadyReviewed,
  conflict: "This cannot be done in the salon's current state. The page has been reloaded.",
  rate_limited: "Too many requests. Please wait a while and try again.",
  proof_removed: detail.removed,
  not_found: "That item was not found.",
  bad_input: "Please check the reason: it is required and can be up to 500 characters.",
  super_admin_limit: "There can be at most 2 super admins. Change another super admin's role first.",
  last_super_admin: "This is the last active super admin. Make someone else a super admin first.",
  self_action: "You cannot do this to your own account. Ask another super admin.",
  already_exists: "That email already has an account or a pending invite.",
  timeout: "The server took too long. Try again.",
  network: "No connection. Check your internet and try again.",
  unknown: "Something went wrong. Try again.",
};
export const retry = "Try again";
