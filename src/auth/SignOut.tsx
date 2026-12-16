"use client";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";
import type { ReactNode } from "react";

/** With an icon as children: the sidebar icon button (named by aria-label). Without: a plain text button. */
export function SignOut({ children }: { children?: ReactNode }) {
  return (
    <button
      type="button"
      className={children ? "icon-btn" : "plain"}
      aria-label={children ? shell.bar.signOut : undefined}
      title={children ? shell.bar.signOut : undefined}
      onClick={async () => {
        await browserClient().auth.signOut();
        window.location.assign("/login"); // full load: drops every cached page
      }}
    >
      {children ?? shell.bar.signOut}
    </button>
  );
}
