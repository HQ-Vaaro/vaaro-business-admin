"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Desktop: the menu is always shown. Small screens: it sits behind a Menu button (aria-expanded) and closes after a page change. */
export function SideMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const path = usePathname();
  useEffect(() => {
    // collapse once on small screens; on desktop the CSS ignores `hidden` state because the button is not shown there
    if (window.matchMedia("(max-width: 900px)").matches) setOpen(false);
  }, [path]);
  return (
    <>
      <button type="button" className="side-toggle plain" aria-expanded={open} aria-controls="side-body" onClick={() => setOpen((o) => !o)}>Menu</button>
      <div id="side-body" className="side-body" hidden={!open}>{children}</div>
    </>
  );
}
