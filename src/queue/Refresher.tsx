"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { queue } from "../strings/queue";

/** Refresh button plus refresh when the window regains focus. No timers, no polling (TE-06). */
export function Refresher({ label = queue.refresh }: { label?: string }) {
  const router = useRouter();
  useEffect(() => {
    const on = () => router.refresh();
    window.addEventListener("focus", on);
    return () => window.removeEventListener("focus", on);
  }, [router]);
  return <button type="button" className="plain" onClick={() => router.refresh()}>{label}</button>;
}
