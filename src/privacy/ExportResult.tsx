"use client";
import { useState } from "react";
import type { DpdpExport } from "../admin-client";
import { formatIst } from "../queue/format";
import { privacy } from "../strings/privacy";

const t = privacy.exportResult;

/** The export link, shown once. It lives only in this component's state (not the URL, storage or cookies). */
export function ExportResult({ link }: { link: DpdpExport }) {
  const [msg, setMsg] = useState<string | null>(null);
  const expires = formatIst(new Date(Date.now() + link.expires_in * 1000).toISOString());
  async function copy() {
    try { await navigator.clipboard.writeText(link.url); setMsg(t.copied); } catch { setMsg(t.copyFailed); }
  }
  return (
    <section aria-labelledby="export-h" className="panel">
      <h2 id="export-h">{t.title}</h2>
      <p role="alert" className="err">{t.warning}</p>
      <p>{t.once}</p>
      <label htmlFor="export-link">{t.linkLabel}</label>
      <input id="export-link" readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} />
      <p>{t.expires(expires)}</p>
      <p><button type="button" onClick={copy}>{t.copy}</button> <span role="status">{msg}</span></p>
    </section>
  );
}
