#!/usr/bin/env node
// TE-11 gate: feature flags exist only for staged rollout of reviewed features, listed in feature-flags.json.
// Code reads a flag as featureFlag("key"). Fails on: a flag used but not listed, a listed flag nothing uses
// (unless `unusedReason` says why), an entry missing owner/description/review reference/removal date,
// a removal date in the past, a duplicate key, or a key named like an offer or fee (FE-09).
// Usage: node scripts/flags-manifest.mjs
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)); // repository root
const SKIP = /(^|\/)(node_modules|\.next|dist|build|coverage|\.turbo|supabase\/\.temp)(\/|$)|\.(test|spec)\.|\.d\.ts$|\/flags\/manifest\.ts$/;
const CODE = /\.(m?[jt]sx?|cts)$/;
const CALL = /\bfeatureFlag\(\s*["']([^"']+)["']/g;
const MONEY = /offer|fee|discount|coupon|promo|surcharge|commission/i; // FE-09
const REQUIRED = ["description", "owner", "reviewRef", "removeBy"];

/** Map of flag key -> files (relative to `dir`) that call featureFlag("key"). */
export const usedFlags = (dir, scan = ["app", "src", "apps"]) => {
  const found = {};
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name), rel = relative(dir, p);
      if (SKIP.test(rel + (e.isDirectory() ? "/" : ""))) continue;
      if (e.isDirectory()) walk(p);
      else if (CODE.test(e.name)) {
        for (const [, key] of readFileSync(p, "utf8").matchAll(CALL)) (found[key] ??= []).includes(rel) || found[key].push(rel);
      }
    }
  };
  for (const s of scan) { try { walk(join(dir, s)); } catch (e) { if (e.code !== "ENOENT") throw e; } }
  return found;
};

export const flagProblems = (manifest, used, today = new Date()) => {
  const out = [], listed = new Map();
  for (const f of manifest.flags ?? []) {
    const k = f.key;
    if (listed.has(k)) out.push(`flag "${k}" is listed twice`);
    listed.set(k, f);
    if (MONEY.test(k)) out.push(`flag "${k}": FE-09 forbids flags named like an offer or fee`);
    for (const r of REQUIRED) if (!String(f[r] ?? "").trim()) out.push(`flag "${k}": ${r} is missing (TE-11)`);
    if (f.removeBy && !(Date.parse(f.removeBy) >= today.getTime() - 86_400_000)) out.push(`flag "${k}": removeBy ${f.removeBy} is past or not a date; remove the flag`);
    if (!used[k] && !String(f.unusedReason ?? "").trim()) out.push(`flag "${k}": nothing uses it; remove it or give an unusedReason`);
  }
  for (const [k, files] of Object.entries(used)) if (!listed.has(k)) out.push(`flag "${k}" is used in ${files.join(", ")} but is not in the manifest (TE-11)`);
  return out;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = JSON.parse(readFileSync(join(root, "feature-flags.json"), "utf8"));
  const problems = flagProblems(manifest, usedFlags(root));
  for (const p of problems) console.error(`Flags: ${p}`);
  console.log(`Feature flags: ${manifest.flags.length} listed, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
