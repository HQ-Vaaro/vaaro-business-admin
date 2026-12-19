"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { reviewNextFree } from "../admin-client";
import { browserClient } from "../supabase/browser";
import { nextFreeText as list } from "../strings/approvals";
import { errorText } from "./run";

/** "Review next free" (PR-28): the oldest waiting salon nobody else has open. The database picks it; a link would go stale. */
export function NextFree({ icon }: { icon?: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function go() {
    setBusy(true);
    setNote(null);
    try {
      const id = await reviewNextFree(browserClient());
      if (id) return router.push(`/salons/${id}`);
      setNote(list.noneFree);
    } catch (e) {
      setNote(errorText(e));
    }
    setBusy(false);
  }
  return (
    <span className="next-free">
      <button type="button" onClick={go} disabled={busy} aria-describedby={note ? "next-free-note" : undefined}>{icon}{list.label}</button>
      {note && <span id="next-free-note" role="status" className="lbl">{note}</span>}
    </span>
  );
}
