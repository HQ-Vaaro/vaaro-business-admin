// Single-key shortcuts switch (WCAG 2.1.4, approved design "Preferences: keyboard shortcuts"). Kept per browser (lead, 18 Dec).
const KEY = "vaaro-admin.single-key-shortcuts";

export const shortcutsOn = (): boolean => {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
};
export const setShortcutsOn = (on: boolean): void => {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch { /* storage blocked: the default stays */ }
};
