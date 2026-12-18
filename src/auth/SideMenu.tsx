"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Laptop (design widths 1024 to 1440): the menu is always shown, as a rail at 1100 px and below. Below 760 px it sits behind a Menu button (aria-expanded) and closes after a page change. */
export function SideMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(max-width: 760px)").matches) setOpen(false);
  }, [path]);
  return (
    <>
      <button type="button" className="side-toggle plain" aria-expanded={open} aria-controls="side-body" onClick={() => setOpen((o) => !o)}>Menu</button>
      <div id="side-body" className="side-body" hidden={!open}>{children}</div>
    </>
  );
}
