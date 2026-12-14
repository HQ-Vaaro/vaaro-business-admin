import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { flagProblems, usedFlags } from "./flags-manifest.mjs";

const today = new Date("2026-12-14");
const flag = (o = {}) => ({
  key: "new_queue_view", description: "Staged rollout of the queue view", owner: "Encircle", default: false,
  reviewRef: "Review note 2026-12-20", introduced: "2026-12-14", removeBy: "2027-03-01", ...o,
});
const check = (flags, used = {}) => flagProblems({ version: 1, flags }, used, today);

test("TE-11: the empty manifest with no flag use passes", () => {
  assert.deepEqual(check([]), []);
});

test("TE-11: a flag used in code but missing from the manifest fails", () => {
  const p = check([], { ghost: ["apps/web/app/page.tsx"] });
  assert.equal(p.length, 1);
  assert.match(p[0], /ghost.*page\.tsx.*not in the manifest/);
});

test("TE-11: a complete, used flag passes", () => {
  assert.deepEqual(check([flag()], { new_queue_view: ["a.ts"] }), []);
});

test("TE-11: an entry without description, review reference, owner or removal date fails", () => {
  for (const f of ["description", "reviewRef", "owner", "removeBy"]) {
    const p = check([flag({ [f]: "" })], { new_queue_view: ["a.ts"] });
    assert.equal(p.length, 1, f);
    assert.match(p[0], new RegExp(f));
  }
});

test("TE-11: a removal date already past fails", () => {
  assert.match(check([flag({ removeBy: "2026-12-01" })], { new_queue_view: ["a.ts"] })[0], /past/);
});

test("TE-11: an unused flag needs a stated reason", () => {
  assert.match(check([flag()])[0], /nothing uses/);
  assert.deepEqual(check([flag({ unusedReason: "Code lands in the next task" })]), []);
});

test("FE-09: a flag named like an offer or fee fails", () => {
  for (const key of ["launch_offer", "salon_fee_v2", "free_discount"]) {
    const p = check([flag({ key })], { [key]: ["a.ts"] });
    assert.ok(p.some((m) => /FE-09/.test(m)), key);
  }
});

test("TE-11: duplicate keys fail", () => {
  assert.ok(check([flag(), flag()], { new_queue_view: ["a.ts"] }).some((m) => /twice/.test(m)));
});

test("usedFlags finds featureFlag(\"key\") calls and skips tests, node_modules and the manifest files", () => {
  const dir = mkdtempSync(join(tmpdir(), "flags-"));
  mkdirSync(join(dir, "apps/web/node_modules/x"), { recursive: true });
  writeFileSync(join(dir, "apps/web/page.tsx"), `if (featureFlag("new_queue_view")) {}\nfeatureFlag('other_one')`);
  writeFileSync(join(dir, "apps/web/page.test.ts"), `featureFlag("only_in_test")`);
  writeFileSync(join(dir, "apps/web/node_modules/x/i.js"), `featureFlag("dep_flag")`);
  assert.deepEqual(usedFlags(dir), { new_queue_view: ["apps/web/page.tsx"], other_one: ["apps/web/page.tsx"] });
});
