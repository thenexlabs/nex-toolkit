#!/usr/bin/env node
/**
 * Fails when a NixGuard logo in this repository is not the current one:
 *   - a copy named in brand-logo.json is missing or was changed by hand
 *   - a file still draws the retired solid mark, or is one of its old pictures
 * The same file in every repository: change it in nex-toolkit brand-assets/nixguard/logo first,
 * then run build.mjs there. A drawing that may stay (another brand's) goes in brand-logo.json
 * under "allowed", with the reason.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lock = JSON.parse(readFileSync(join(root, "brand-logo.json"), "utf8"));
const sha = (body) => createHash("sha256").update(body).digest("hex");

/** The inner arc of the solid mark, in the three sizes it was drawn at. */
const RETIRED_ARCS = ["37.74 40.19A10 10", "39.23 42.32A12.6 12.6", "39.87 43.23A13.71 13.71"];
/** The first 16 characters of the fingerprints of its pictures. */
const RETIRED_PICTURES = new Set(["0442a28e7e1a6a62", "275bf6d516b3b4d4", "4a07a33f5973074d", "8b6fa6f6145c3527", "9b2880a659dcab95", "c2966a5acf661ac4", "c74437f0337af283", "e96f607d0a337fa5", "fd1853842a38d55a"]);

const problems = [];
for (const [file, expected] of Object.entries(lock.files)) {
  if (!existsSync(join(root, file))) problems.push(`${file}: missing`);
  else if (sha(readFileSync(join(root, file))) !== expected) problems.push(`${file}: not the copy made from the master`);
}
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\0").filter(Boolean);
for (const file of tracked) {
  if (file in lock.allowed || file === "scripts/check-logo.mjs" || !existsSync(join(root, file))) continue;
  if (/\.(png|ico|jpe?g|webp|icns)$/i.test(file)) {
    if (RETIRED_PICTURES.has(sha(readFileSync(join(root, file))).slice(0, 16))) problems.push(`${file}: a picture of the retired solid logo`);
  } else if (/\.(svg|tsx?|jsx?|mjs|cjs|html|css)$/i.test(file)) {
    const text = readFileSync(join(root, file), "utf8");
    if (RETIRED_ARCS.some((arc) => text.includes(arc))) problems.push(`${file}: draws the retired solid logo`);
  }
}
if (problems.length) {
  console.error(`NixGuard logo: ${problems.length} to fix. Make copies with nex-toolkit brand-assets/nixguard/logo/build.mjs.\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`NixGuard logo: ${Object.keys(lock.files).length} copies match the master, no old one left.`);
