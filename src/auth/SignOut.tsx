"use client";
import { browserClient } from "../supabase/browser";
import { shell } from "../strings/shell";

export function SignOut() {
  return (
    <button
      className="plain"
      onClick={async () => {
        await browserClient().auth.signOut();
        window.location.assign("/login"); // full load: drops every cached page
      }}
    >
      {shell.bar.signOut}
    </button>
  );
}
