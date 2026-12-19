// Approved design "Preferences: keyboard shortcuts" (WCAG 2.1.4). Server-only text: kept out of the shared shell strings (TE-06).
export const prefs = {
  title: "Keyboard shortcuts",
  sub: "Your own setting in this browser. It changes nothing for anyone else.",
  switchTitle: "Single-key shortcuts",
  switchBody: "J, K, Enter and / on the approvals queue. They work only while the table has focus, and never while you type in a field. Switch them off if you use a screen reader or voice control, because J, K and / can clash with their keys.",
  on: "On", off: "Off",
  tableTitle: "What each shortcut does",
  cols: ["Keys", "What it does", "Where it works"],
  rows: [
    [["Ctrl", "K"], "Open the command menu to find a salon, customer or page", "Anywhere (a key combination, not affected by the switch)"],
    [["Esc"], "Close a dialog, drawer or menu", "Anywhere"],
    [["J"], "Next salon in the list", "Approvals queue, only with the table focused"],
    [["K"], "Previous salon in the list", "Approvals queue, only with the table focused"],
    [["Enter"], "Open the selected salon (it only opens, it never decides)", "Approvals queue, only with the table focused"],
    [["/"], "Jump to the search box", "Approvals queue, only with the table focused"],
    [["↑", "↓"], "Move in the results, then Enter to open", "Command menu"],
  ] as [string[], string, string][],
  neverTitle: "These actions never have a shortcut",
  neverBody: "Approve, reject, suspend, reinstate, export and erase are buttons with a confirm step. Enter never submits their dialogs, so a stray key cannot do any of them.",
  account: "Account",
};
