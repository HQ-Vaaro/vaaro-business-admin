"use client";
import { useEffect, useRef, useState } from "react";
import { admins } from "../strings/admins";

/** Shows a one-time temporary password. It lives only in the props of this component: no storage, no URL, no log. */
export function SecretDialog({ title, password, onClose }: { title: string; password: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  const s = admins.secret;
  return (
    <dialog ref={ref} aria-labelledby="secret-title" onClose={onClose} className="wide">
      <h2 id="secret-title">{title}</h2>
      <p role="alert" className="err">{s.warning}</p>
      <p>{s.label}: <code data-testid="temp-password">{password}</code></p>
      <p className="muted">{s.once}</p>
      <p>
        <button type="button" onClick={async () => { await navigator.clipboard?.writeText(password).then(() => setCopied(true), () => setCopied(false)); }}>{s.copy}</button>{" "}
        <button type="button" className="plain" onClick={() => ref.current?.close()}>{s.close}</button>
      </p>
      {copied && <p role="status">{s.copied}</p>}
    </dialog>
  );
}
