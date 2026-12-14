#!/usr/bin/env node
// Fails when db-contract.json is missing or malformed, or when the pinned types do not mention a function the app calls.
// A stale contract is caught here; a changed function signature is caught by `pnpm typecheck`.
import { readFileSync } from "node:fs";

const problems = [];
let contract = {};
try {
  contract = JSON.parse(readFileSync("db-contract.json", "utf8"));
} catch {
  problems.push("db-contract.json is missing or is not JSON: run pnpm sync-types <path to vaaro checkout>");
}
if (!/^\d{14}$/.test(contract.lastMigration ?? "")) problems.push("db-contract.json: lastMigration must be a 14-digit migration number");
if (!/^[0-9a-f]{40}$/.test(contract.vaaroCommit ?? "")) problems.push("db-contract.json: vaaroCommit must be a full commit id");

const types = readFileSync("src/db/database.types.ts", "utf8");
const client = readFileSync("src/admin-client.ts", "utf8");
for (const [, fn] of client.matchAll(/\.rpc\(\s*"([a-z_0-9]+)"/g)) {
  if (!new RegExp(`\\b${fn}\\b`).test(types)) problems.push(`admin-client calls ${fn}, which is not in the pinned database types`);
}
for (const p of problems) console.error(`Contract: ${p}`);
console.log(`Database contract: migration ${contract.lastMigration ?? "?"}, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
