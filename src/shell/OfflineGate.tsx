"use client";
import { useEffect, useState, type ReactNode } from "react";

const time = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();

/** A-095: offline banner. The last loaded data stays readable; every form control in the page is paused (fieldset disabled) until the browser is back online. */
export function OfflineGate({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);
  const [loadedAt] = useState(() => new Date());
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  return (
    <>
      {offline && (
        <div className="offline" role="status">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M8.5 16a5 5 0 0 1 3.5-1.5M2 9.5a14 14 0 0 1 4.3-2.6M10 5.2A14 14 0 0 1 22 9.5M16.2 12.2A9.5 9.5 0 0 1 19 14M12 19.5v.1" /></svg>
          <b>You are offline.</b>
          <span>Showing what was loaded at {time(loadedAt)}. Actions are paused until you reconnect.</span>
          <button type="button" onClick={() => window.location.reload()}>Retry now</button>
        </div>
      )}
      <fieldset className="gate" disabled={offline}>{children}</fieldset>
    </>
  );
}
