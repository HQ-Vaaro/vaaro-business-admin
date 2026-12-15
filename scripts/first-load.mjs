// Prints first-load JS (gzip) per route from the last `next build` and fails above 150 KB (TE-06).
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const stats = JSON.parse(readFileSync(".next/diagnostics/route-bundle-stats.json", "utf8"));
let worst = 0;
for (const r of stats) {
  const kb = r.firstLoadChunkPaths.filter((p) => p.endsWith(".js")).reduce((n, p) => n + gzipSync(readFileSync(p)).length, 0) / 1024;
  worst = Math.max(worst, kb);
  console.log(`${kb.toFixed(1).padStart(7)} KB  ${r.route}`);
}
console.log(`worst ${worst.toFixed(1)} KB (budget 150)`);
process.exit(worst > 150 ? 1 : 0);
