// Dialog and error text used by client components (ReasonDialog, run.ts). English only.
import type { AdminErrorCode } from "../admin-client";

export const decide = { // ReasonDialog (Reinstate on A-040 uses it too)
  cancel: "Cancel",
  reasonLabel: "Reason",
  reasonRequired: "A reason is required.",
  working: "Working…",
  alreadyReviewed: "This application was already reviewed. The page has been reloaded.",
};

/** Plain-language text for every AdminError code (never the raw database message). */
export const errors: Record<AdminErrorCode, string> = {
  not_allowed: "Your role cannot do this.",
  needs_stepup: "A fresh authenticator code is needed. Please try again.",
  already_reviewed: decide.alreadyReviewed,
  conflict: "This cannot be done in the salon's current state. The page has been reloaded.",
  rate_limited: "Too many requests. Please wait a while and try again.",
  proof_removed: "Removed after 30 days", // same as proofView.removed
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
