import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

// Exercise the real build and checker without changing the working tree.
function checkFixture(t, { source, omit }) {
  const cwd = mkdtempSync(join(tmpdir(), "nex-tokens-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const dir of ["src", "scripts"]) mkdirSync(join(cwd, dir));
  for (const file of ["src/tokens.mjs", "scripts/build.mjs", "scripts/check.mjs", "package.json"]) {
    copyFileSync(new URL("../" + file, import.meta.url), join(cwd, file));
  }
  if (source) appendFileSync(join(cwd, "src/tokens.mjs"), "\n" + source);
  execFileSync(process.execPath, ["scripts/build.mjs"], { cwd });
  if (omit) rmSync(join(cwd, "dist", omit));
  const result = spawnSync(process.execPath, ["scripts/check.mjs"], { cwd, env: {}, encoding: "utf8" });
  assert.equal(result.status, 1, result.stderr);
  return result.stdout + result.stderr;
}

test("losing a documented name in every brand fails the checks", (t) => {
  const output = checkFixture(t, { source: `
    for (const brand of Object.values(brands)) {
      for (const mode of Object.values(brand.modes)) delete mode.color.scrim;
    }
  ` });
  assert.match(output, /missing.*scrim/i);
});

test("a missing Tailwind type declaration fails the checks", (t) => {
  assert.match(checkFixture(t, { omit: "tailwind-preset.d.ts" }), /tailwind-preset\.d\.ts missing/);
});

test("cyan in a hex or RGB shadow fails the brand check", (t) => {
  for (const color of ["#0ff8", "#00ffff", "rgba(0, 255, 255, 0.5)", "rgb(0 255 255.0)", "rgb(0% 100% 100%)"]) {
    const output = checkFixture(t, { source: `modes.light.shadow.key = "0 0 2px ${color}";` });
    assert.match(output, /nex\.light\.shadow\.key contains cyan/);
  }
});
