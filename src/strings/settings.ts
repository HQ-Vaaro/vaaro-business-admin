// Settings editor (Task 20). English only (plan Question 4 default).
import type { AdminErrorCode } from "../admin-client";

export const settings = {
  nav: "Settings",
  title: "Settings",
  intro: "Rule values the apps read. Every change needs a reason and a fresh authenticator code, is saved as a new version and is written to the audit log.",
  caption: (area: string) => `${area} settings`,
  cols: { rule: "Rule", setting: "Setting", value: "Value", launch: "Launch value", changed: "Last changed", action: "Action" },
  rulePending: "Rule pending",
  neverChanged: "Not changed since launch",
  changedBy: (by: string | null, at: string) => `${by ?? "Unknown"}, ${at}`,
  edit: "Edit",
  editLabel: (label: string) => `Edit: ${label}`,
  history: "History",
  historyLabel: (label: string) => `History: ${label}`,
  readOnlyReason: (roles: string) => `Only ${roles} can change this.`,
  readOnly: "Read only",
  yes: "Yes",
  no: "No",
  saved: "Saved.",
  empty: "No settings are available to your role.",
};

export const areas = ["Booking", "Queue", "OTP and sign-in", "Media", "Shadow fee (analysis only)", "Admin security", "Other"] as const;

export const dialog = {
  title: (label: string) => `Change: ${label}`,
  current: (v: string) => `Current value: ${v}`,
  valueLabel: "New value",
  reasonLabel: "Reason",
  reasonHint: "Saved in the audit log and the history. Up to 500 characters.",
  reasonRequired: "A reason is required.",
  save: "Save change",
  cancel: "Cancel",
  working: "Working…",
  restart: (n: string) => `Also needed: ${n}`,
  intRange: (min: number, max: number, unit: string | null) => `Enter a whole number between ${min} and ${max}${unit ? ` ${unit}` : ""}.`,
  numRange: (min: number, max: number, unit: string | null) => `Enter a number between ${min} and ${max}${unit ? ` ${unit}` : ""}.`,
  oneOf: (v: string[]) => `Choose one of: ${v.join(", ")}.`,
  chooseBool: "Choose Yes or No.",
  textRequired: "Enter a value.",
  unchanged: "This is already the current value.",
  rangeHint: (min: number, max: number, unit: string | null) => `Allowed: ${min} to ${max}${unit ? ` ${unit}` : ""}.`,
};

export const historyPage = {
  back: "Back to settings",
  title: (label: string) => `History: ${label}`,
  current: (v: string) => `Current value: ${v}`,
  caption: "Changes, newest first",
  cols: { when: "When", who: "Who", change: "Change", why: "Why", action: "Action" },
  change: (o: string, n: string) => `${o} → ${n}`,
  unknownWho: "Unknown",
  empty: "This setting has not been changed since launch.",
  older: "Older changes",
  rollback: "Roll back",
  rollbackLabel: (o: string) => `Roll back to ${o}`,
  rollbackTitle: (o: string) => `Roll back to ${o}?`,
  rollbackBody: "The old value is written back as a new version. The history is never rewritten.",
  rollbackDone: "Rolled back. The old value is now a new version.",
  notFound: "That setting was not found.",
};

/** Plain-language text for every AdminError code (never the raw database message). */
export const errors: Record<AdminErrorCode, string> = {
  not_allowed: "Your role cannot change this setting. The attempt was recorded.",
  needs_stepup: "A fresh authenticator code is needed. Please try again.",
  already_reviewed: "Something went wrong. Try again.",
  conflict: "This was changed by someone else. Reload the page to see the latest value.",
  rate_limited: "Too many requests. Please wait a while and try again.",
  proof_removed: "Something went wrong. Try again.",
  not_found: "That setting was not found.",
  bad_input: "The server did not accept this value. Check the allowed range and that the reason is 1 to 500 characters.",
  super_admin_limit: "Something went wrong. Try again.", // account management only; never raised on this screen
  last_super_admin: "Something went wrong. Try again.",
  self_action: "Something went wrong. Try again.",
  already_exists: "Something went wrong. Try again.",
  review_locked: "Something went wrong. Try again.",
  timeout: "The server took too long. Try again.",
  network: "No connection. Check your internet and try again.",
  unknown: "Something went wrong. Try again.",
};
export const reload = "Reload";
