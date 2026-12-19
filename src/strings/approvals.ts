// A-018..A-021 approval queue and the Review next free button (approved Admin v2 design). English only.

/** Review next free (dashboard, queue, after a decision). */
export const nextFreeText = { label: "Review next free", noneFree: "Every waiting salon is open with another reviewer." };

/** A-018..A-021 approval queue of the approved Admin v2 design. */
export const list = {
  title: "Salon approvals",
  sub: (target: string | null) => `${target ? `Decide within ${target}. ` : ""}Sundays do not count. Review next free skips a salon another reviewer has open.`, // rule: PR-06, PR-23, PR-28
  nextFree: "Review next free",
  nextFreeLoading: "Available when the list has loaded",
  noneFree: "Every waiting salon is open with another reviewer.",
  tabs: { all: "All", overdue: "Overdue", resubmitted: "Resubmitted", mine: "Mine" },
  dueSoon: "Due soon",
  search: "Search salon or owner",
  filters: { area: "Area", type: "Type", docs: "Documents" },
  any: "Any",
  clear: (what: string) => `Clear ${what} filter`,
  docs: { complete: "Photo and proof", new_proof: "New proof", missing: "Photo or proof missing" } as Record<string, string>,
  cols: { salon: "Salon and owner", waiting: "Waiting", area: "Area", type: "Type", docs: "Documents", review: "Review" },
  reviewing: (name: string) => `${name} is reviewing`,
  notOpened: "Not opened",
  open: (name: string) => `Open ${name}`,
  count: (shown: number, total: number) => `${shown} of ${total} waiting`,
  // rule: PR-06 target, PR-28 Due soon; each part is left out when its setting cannot be read
  footer: (target: string | null, soon: number | null) => `Oldest first.${target ? ` Overdue is past ${target}` : ""}${target && soon != null ? `; Due soon starts at ${soon} hours.` : target ? "." : ""}`,
  keys: "Keyboard: click the table, then J and K move, Enter opens.",
  keysOff: "Turn off in Preferences.",
  keysOffNow: "Single-key shortcuts are off.",
  keysOn: "Turn on in Preferences.",
  saveView: "Save view",
  saveTitle: "Save this view",
  saveBody: "Saves the tab, search and filters for you only. It shows under Salon approvals in the sidebar.",
  viewName: "Name",
  save: "Save",
  saved: (name: string) => `Saved “${name}”.`,
  yourViews: "Your views",
  deleteView: (name: string) => `Delete view ${name}`,
  delete: "Delete",
  cancel: "Cancel",
  loading: "Loading the queue...",
  emptyTitle: "Nothing waiting for review",
  emptyBody: "Every salon that sent a profile has a decision. New ones appear here as soon as they are sent, and you get a notification.",
  history: "See review history",
  noMatch: "No salon matches these filters.",
  clearAll: "Clear filters",
  errorTitle: "The list did not load",
  errorBody: "We could not reach the server. Check your connection and try again.",
  retry: "Try again",
  more: "Next 25",
};

