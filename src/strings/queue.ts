// Approval queue and salon detail (Task 7). English only (plan Question 4 default).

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

export { decide, errors } from "./dialogs"; // kept apart so client dialogs do not carry the queue text (TE-06)
export const retry = "Try again";
