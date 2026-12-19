// Privacy rights (DPDP) screens. English only (plan Question 4 default).
import type { AdminErrorCode } from "../admin-client";

export const privacy = {
  title: "Privacy requests",
  empty: "No requests here.",
  next: "Next 25",
  back: "Back to privacy requests",
  filters: { label: "Show", open: "Open", done: "Done", rejected: "Rejected" },
  cols: { requester: "Requester", kind: "Type", status: "Status", received: "Received (IST)", due: "Due" },
  kinds: { access: "Access to data", correction: "Correction", erasure: "Erasure", grievance: "Grievance", nomination: "Nomination" } as Record<string, string>,
  statuses: { open: "Open", in_progress: "In progress", done: "Done", rejected: "Rejected" } as Record<string, string>,
  sla: {
    closed: "Closed",
    dueIn: (days: number) => `Due in ${days} ${days === 1 ? "day" : "days"}`,
    dueInHours: (h: number) => `Due in ${h} ${h === 1 ? "hour" : "hours"}`,
    overdue: (days: number) => `Overdue ${days} ${days === 1 ? "day" : "days"}`,
    dueSoon: "Due soon",
    ackOverdue: "Not acknowledged within 48 hours",
  },
  erased: "Already erased",
  detail: {
    summary: "Request",
    fields: { requester: "Requester", phone: "Phone (masked)", kind: "Type", status: "Status", received: "Received (IST)", due: "Due", details: "Details", approval: "Erasure approval" },
    approved: "Approved by a super admin",
    notApproved: "Not approved yet",
    noDetails: "No details given.",
    erasedNote: "This person's data is already erased, so there is nothing left to approve, execute or export. Close the request with a reason.",
    waitingApproval: "Waiting for a super admin to approve this erasure. Your role cannot approve it.",
    actions: "Actions",
    noActions: "This request is closed.",
  },
  actions: {
    start: "Start",
    requestApproval: "Request erasure approval",
    approve: "Approve erasure",
    execute: "Execute erasure",
    export: "Create export",
    done: "Mark done",
    reject: "Reject with reason",
  },
  dialogs: {
    start: { title: "Start this request?", body: "The request moves to In progress. The person is not contacted.", confirm: "Start" },
    requestApproval: {
      title: "Request erasure approval?", body: "The request moves to In progress and waits for a super admin to approve the erasure.", confirm: "Request approval",
    },
    approve: {
      title: "Approve this erasure", body: "After approval the data can be erased and the login will stop working. Write why you approve. The reason is saved in the audit log.",
      confirm: "Approve erasure", hint: "For example: identity checked on the phone, no open dispute.",
    },
    execute: {
      title: "Erase this person's data?", body: "Personal data is removed and the login stops working at once. This cannot be undone.", confirm: "Erase now",
    },
    export: {
      title: "Create an export", body: "A file with everything held about this person is made. Only one export per person every 24 hours. The reason is saved in the audit log.",
      confirm: "Create export", hint: "For example: access request received on the helpline.",
    },
    done: { title: "Mark this request done?", body: "Use this once the person has been answered.", confirm: "Mark done" },
    reject: {
      title: "Reject this request", body: "The request is closed without action. Write why. The reason is saved in the audit log.",
      confirm: "Reject request", hint: "For example: could not verify who is asking.",
    },
  },
  done: {
    started: "Started. The request is now in progress.",
    approvalRequested: "Approval requested. A super admin can now approve the erasure.",
    approved: "Erasure approved.",
    executed: "Erased. The login no longer works.",
    closed: "Marked done.",
    rejected: "Rejected.",
  },
  exportResult: {
    title: "Export ready",
    warning: "Do not paste in chat; send through the approved route.",
    once: "This link is shown only once. Copy it now; leaving this page loses it.",
    linkLabel: "Export link",
    expires: (at: string) => `The link works until ${at}.`,
    copy: "Copy link",
    copied: "Copied",
    copyFailed: "Could not copy. Select the link and copy it by hand.",
  },
};

/** Plain-language text for every AdminError code on these screens. */
export const privacyErrors: Record<AdminErrorCode, string> = {
  not_allowed: "Your role cannot do this.",
  needs_stepup: "A fresh authenticator code is needed. Please try again.",
  already_reviewed: "This request was already handled. The page has been reloaded.",
  conflict: "This cannot be done in the request's current state. The page has been reloaded.",
  rate_limited: "An export was already made for this person in the last 24 hours. Try again tomorrow.",
  proof_removed: "That file was removed.",
  not_found: "That request was not found.",
  bad_input: "Please check the reason: it is required and can be up to 500 characters.",
  super_admin_limit: "Something went wrong. Try again.", // account management only; never raised on this screen
  last_super_admin: "Something went wrong. Try again.",
  self_action: "Something went wrong. Try again.",
  already_exists: "Something went wrong. Try again.",
  review_locked: "Something went wrong. Try again.",
  timeout: "The server took too long. Try again.",
  network: "No connection. Check your internet and try again.",
  unknown: "Something went wrong. Try again.",
};
