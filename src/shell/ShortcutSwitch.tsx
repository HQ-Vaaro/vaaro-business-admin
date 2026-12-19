"use client";
import { useEffect, useState } from "react";
import { setShortcutsOn, shortcutsOn } from "./shortcuts";

/** On/off switch for single-key shortcuts (WCAG 2.1.4). A real switch role with a visible On/Off word, not colour alone. */
export function ShortcutSwitch({ label, on, off }: { label: string; on: string; off: string }) {
  const [value, setValue] = useState(true);
  useEffect(() => setValue(shortcutsOn()), []);
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} aria-describedby="sk-d" className="switch"
      onClick={() => { setShortcutsOn(!value); setValue(!value); }}>
      <span className="switch-knob" aria-hidden="true" />{value ? on : off}
    </button>
  );
}
