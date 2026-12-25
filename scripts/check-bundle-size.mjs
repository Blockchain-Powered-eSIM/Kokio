// Fails if the Android JS bundle grows past LIMIT_BYTES, so size savings don't quietly drift back.
// When growth is on purpose, raise the limit in the same PR. kokio-perf splits a bundle by package.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// 4.95 MB on 2026-12-25 with tree shaking, plus about 5% room.
const LIMIT_BYTES = 5_200_000;

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "kokio-bundle-"));
const result = spawnSync(
  "npx",
  ["expo", "export", "--platform", "android", "--output-dir", outDir, "--no-bytecode"],
  { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, EXPO_NO_DOTENV: "1" } },
);
if (result.status !== 0) {
  console.error("check-bundle-size: expo export failed.");
  process.exit(result.status ?? 1);
}

const jsDir = path.join(outDir, "_expo/static/js/android");
const bundle = fs.readdirSync(jsDir).find((file) => file.endsWith(".js"));
const size = fs.statSync(path.join(jsDir, bundle)).size;
fs.rmSync(outDir, { recursive: true, force: true });

const mb = (bytes) => `${(bytes / 1e6).toFixed(2)} MB`;

if (size > LIMIT_BYTES) {
  console.error(
    `check-bundle-size: the Android JS bundle is ${mb(size)}, ${mb(size - LIMIT_BYTES)} over the ${mb(LIMIT_BYTES)} limit.\n` +
      "Look for a whole-library or barrel import in this change. If the growth is on purpose,\n" +
      "raise LIMIT_BYTES in scripts/check-bundle-size.mjs in the same PR.",
  );
  process.exit(1);
}

console.log(`check-bundle-size: OK, the Android JS bundle is ${mb(size)} (limit ${mb(LIMIT_BYTES)}, ${mb(LIMIT_BYTES - size)} left).`);
