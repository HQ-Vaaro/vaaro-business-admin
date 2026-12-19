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
};

/** Proof viewer text (browser). The rest of the salon page text is in salon.ts. */
export const proofView = {
  showProof: "Show proof",
  hideProof: "Hide proof",
  showProofFor: (t: string) => `Show proof: ${t}`,
  hideProofFor: (t: string) => `Hide proof: ${t}`,
  linkValid: "Link valid for 5 minutes",
  removed: "Removed after 30 days",
  proofAlt: (t: string) => `Shop proof (${t})`,
  proofFallback: "This file cannot be shown here.",
};

export const decide = {
  title: "Decision",
  suspend: "Suspend",
  unsuspend: "Unsuspend",
  cancel: "Cancel",
  suspendTitle: "Suspend this salon",
  suspendBody: "The salon disappears from booking pages. Customers with bookings are told once; the bookings stay.",
  suspendConfirm: "Suspend salon",
  unsuspendTitle: "Unsuspend this salon",
  unsuspendBody: "The salon returns to the state it was in before the suspension.",
  unsuspendConfirm: "Unsuspend salon",
  reasonLabel: "Reason",
  internalHint: "The reason is saved in the audit log.",
  reasonRequired: "A reason is required.",
  working: "Working…",
  doneSuspended: "Suspended.",
  doneUnsuspended: "Unsuspended.",
  alreadyReviewed: "This application was already reviewed. The page has been reloaded.",
};

/** Plain-language text for every AdminError code (never the raw database message). */
export const errors: Record<AdminErrorCode, string> = {
  not_allowed: "Your role cannot do this.",
  needs_stepup: "A fresh authenticator code is needed. Please try again.",
  already_reviewed: decide.alreadyReviewed,
  conflict: "This cannot be done in the salon's current state. The page has been reloaded.",
  rate_limited: "Too many requests. Please wait a while and try again.",
  proof_removed: proofView.removed,
  not_found: "That item was not found.",
  bad_input: "Please check the reason: it is required and can be up to 500 characters.",
  super_admin_limit: "There can be at most 2 super admins. Change another super admin's role first.",
  last_super_admin: "This is the last active super admin. Make someone else a super admin first.",
  self_action: "You cannot do this to your own account. Ask another super admin.",
  already_exists: "That email already has an account or a pending invite.",
  review_locked: "Another reviewer has this salon open, so Approve and Reject are off. Take over to decide.",
  timeout: "The server took too long. Try again.",
  network: "No connection. Check your internet and try again.",
  unknown: "Something went wrong. Try again.",
};
export const retry = "Try again";
