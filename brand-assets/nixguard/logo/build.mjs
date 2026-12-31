#!/usr/bin/env node
/**
 * Draws every copy of the NixGuard logo from the one master, logo.mjs.
 *
 *   node build.mjs                       the files in this folder
 *   node build.mjs --workspace <folder>  also every repository cloned side by side in that folder
 *   node build.mjs --listings <folder>   also the pictures that store and directory pages ask for
 *
 * Each repository also gets brand-logo.json (the fingerprint of every copy) and
 * scripts/check-logo.mjs, which its tests run: it fails when a copy was changed by hand or an
 * older logo comes back. Needs Playwright with Chromium, found the usual way for Node.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { BLACK, BOX, PATH, SOLID, STROKES, logoGroup, solidGroup, svg, tile } from "./logo.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? null : resolve(process.argv[at + 1] ?? "."); };
const workspace = option("--workspace");
const listings = option("--listings");

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const page = await browser.newPage();

/** Draw an SVG at 4 to 16 times its size, bring it down smoothly, and return the pixels. */
async function pixels(source, width, height = width) {
  const base64 = await page.evaluate(async ({ source, width, height }) => {
    const image = new Image();
    let scale = Math.max(1, Math.min(16, 2 ** Math.floor(Math.log2(2048 / Math.max(width, height)))));
    image.src = URL.createObjectURL(new Blob([source.replace(/ width="[^"]*" height="[^"]*">/, ` width="${width * scale}" height="${height * scale}">`)], { type: "image/svg+xml" }));
    await image.decode();
    let from = image;
    let canvas;
    for (; ; scale /= 2) {
      canvas = new OffscreenCanvas(width * scale, height * scale);
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(from, 0, 0, canvas.width, canvas.height);
      if (scale <= 1) break;
      from = canvas;
    }
    const { data } = canvas.getContext("2d").getImageData(0, 0, width, height);
    let text = "";
    for (let i = 0; i < data.length; i += 32768) text += String.fromCharCode(...data.subarray(i, i + 32768));
    return btoa(text);
  }, { source, width, height });
  return Buffer.from(base64, "base64");
}

/** A PNG. `opaque` leaves the transparency layer out, as the App Store requires. */
async function png(source, width, { height = width, opaque = false } = {}) {
  const rgba = await pixels(source, width, height);
  const depth = opaque ? 3 : 4;
  const rows = Buffer.alloc(height * (1 + width * depth));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) rgba.copy(rows, y * (1 + width * depth) + 1 + x * depth, (y * width + x) * 4, (y * width + x) * 4 + depth);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = opaque ? 2 : 6;
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

async function ico(source, sizes = [16, 32, 48]) {
  const images = await Promise.all(sizes.map((size) => png(source, size)));
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    head[at] = sizes[i]; head[at + 1] = sizes[i];
    head.writeUInt16LE(1, at + 4); head.writeUInt16LE(32, at + 6); head.writeUInt32LE(image.length, at + 8); head.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([head, ...images]);
}

// The shapes. Transparent for dark grounds; a black tile everywhere else, because the white tube disappears on white.
const bare = svg(BOX, BOX, logoGroup(0, 0, BOX));
const tab = tile(64, 0.96); // favicons: as large as it goes, so 16 px stays readable
const app = tile(1024, 0.8); // app icons: the system rounds the corners
const rounded = tile(1024, 0.86, 0.22); // where nothing else rounds the corners
const solid = (color, share = 1) => svg(BOX, BOX, solidGroup((BOX * (1 - share)) / 2, (BOX * (1 - share)) / 2, BOX * share, color));
const fitted = (share) => svg(BOX, BOX, logoGroup((BOX * (1 - share)) / 2, (BOX * (1 - share)) / 2, BOX * share));

/** The logo and the word NixGuard. The word is the marketing site's own path, passed in. */
const lockup = (word, ground) => svg(349, 57, ground === "dark"
  ? `${logoGroup(0, 0.48, 56)}\n  <path fill="#F5F7F5" d="${word}"/>`
  : `<rect y="0.48" width="56" height="56" rx="12.32" fill="${BLACK}"/>\n  ${logoGroup(3.92, 4.4, 48.16)}\n  <path fill="#0B0D0C" d="${word}"/>`);

const DATA_NOTE = "Generated by nex-toolkit brand-assets/nixguard/logo/build.mjs from logo.mjs. Do not edit: change the master and run it again.";
const data = (quote) => {
  const q = (text) => quote + text + quote;
  return `/**\n * The NixGuard logo as strokes, drawn over each other from the outside in.\n * ${DATA_NOTE}\n */\nexport const NIXGUARD_LOGO = {\n  box: ${BOX},\n  path: ${q(PATH)},\n  strokes: [\n${STROKES.map((s) => `    { width: ${s.width}, color: ${q(s.color)}, opacity: ${s.opacity} },`).join("\n")}\n  ],\n} as const;\n`;
};

const own = { "logo.svg": bare, "logo-tile.svg": app, "logo-tile-rounded.svg": rounded, "logo-solid-on-dark.svg": solid(SOLID.onDark), "logo-solid-on-light.svg": solid(SOLID.onLight), "logo-1024.png": await png(bare, 1024), "logo-tile-1024.png": await png(app, 1024, { opaque: true }) };
for (const [file, body] of Object.entries(own)) writeFileSync(join(HERE, file), body);

if (workspace) {
  const wordFile = readFileSync(join(workspace, "nex-sites/sites/nixguard/public/brand/nixguard-logo-dark.svg"), "utf8");
  const word = wordFile.match(/<path fill="#F5F7F5" d="([^"]+)"/)[1];
  const repos = {
    "nix-chat": {
      "public/favicon.svg": tab, "public/favicon.ico": await ico(tab),
      "public/icon-512.png": await png(app, 512, { opaque: true }), "public/apple-touch-icon.png": await png(app, 512, { opaque: true }),
      "public/images/logo.png": await png(bare, 512), "public/images/logo.svg": bare, "public/brand/nixguard-logo-dark.svg": lockup(word, "dark"),
    },
    "nex-sites": {
      "sites/nixguard/app/icon.svg": tab, "sites/nixguard/app/favicon.ico": await ico(tab), "sites/nixguard/app/apple-icon.png": await png(app, 180, { opaque: true }),
      "sites/nixguard/public/brand/nixguard-icon.svg": tab, "sites/nixguard/public/brand/nixguard-icon-512.png": await png(app, 512, { opaque: true }),
      "sites/nixguard/public/brand/nixguard-mark.svg": bare,
      "sites/nixguard/public/brand/nixguard-logo-dark.svg": lockup(word, "dark"), "sites/nixguard/public/brand/nixguard-logo-light.svg": lockup(word, "light"),
      "packages/site-kit/brand/nixguard-logo.ts": data('"'),
    },
    "nixguard-desktop": {
      "assets/logo.png": await png(bare, 512), "assets/icon.png": await png(rounded, 1024), "assets/icon-mac.png": await png(tile(1024, 0.84, 0.225, 100), 1024),
      "assets/tray.png": await png(tile(64, 0.98, 0.5), 18), "assets/tray@2x.png": await png(tile(64, 0.98, 0.5), 36),
    },
    "nixguard-chrome-extension": {
      "logo.png": await png(bare, 512),
      ...Object.fromEntries(await Promise.all([16, 32, 48, 128].map(async (size) => [`icons/${size}.png`, await png(tile(64, 1, 0.5), size)]))),
      "store/store-icon-128.png": await png(tile(128, 0.86, 0.22, 16), 128),
    },
    "nixguard-mobile": {
      "assets/images/icon.png": await png(app, 1024), "assets/images/icon-ios.png": await png(app, 1024, { opaque: true }),
      "assets/images/adaptive-icon.png": await png(fitted(0.56), 1024), "assets/images/adaptive-monochrome.png": await png(solid("#FFFFFF", 0.56), 1024),
      "assets/images/notification-icon.png": await png(solid("#FFFFFF"), 96), "assets/images/splash-icon.png": await png(bare, 512),
      "src/theme/nixguardLogo.ts": data("'"),
    },
    "nixguard-mcp": { "icon.png": await png(app, 1024) },
    "nixguard-for-jira": { "static/icon.png": await png(app, 1024) },
  };
  const master = createHash("sha256").update(bare).digest("hex");
  for (const [repo, files] of Object.entries(repos)) {
    const root = join(workspace, repo);
    if (!existsSync(root)) { console.log(`skipped ${repo}: not in ${workspace}`); continue; }
    const put = (file, body) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), body); };
    for (const [file, body] of Object.entries(files)) put(file, body);
    const before = existsSync(join(root, "brand-logo.json")) ? JSON.parse(readFileSync(join(root, "brand-logo.json"), "utf8")) : {};
    put("brand-logo.json", `${JSON.stringify({
      $comment: "Every copy of the NixGuard logo in this repository. Written by nex-toolkit brand-assets/nixguard/logo/build.mjs; scripts/check-logo.mjs checks it.",
      master, files: Object.fromEntries(Object.entries(files).map(([file, body]) => [file, createHash("sha256").update(body).digest("hex")])), allowed: before.allowed ?? {},
    }, null, 2)}\n`);
    put("scripts/check-logo.mjs", readFileSync(join(HERE, "check-logo.mjs")));
    console.log(`${repo}: ${Object.keys(files).length} files`);
  }
}

if (listings) {
  mkdirSync(listings, { recursive: true });
  const canvas = (width, height, size) => svg(width, height, `<rect width="${width}" height="${height}" fill="${BLACK}"/>\n  ${logoGroup((width - size) / 2, (height - size) / 2, size)}`);
  const pictures = {
    "square-1024.png": [app, 1024], "square-512.png": [app, 512], "square-400.png": [app, 400], "square-300.png": [app, 300], "square-240.png": [app, 240],
    "transparent-1024.png": [bare, 1024], "microsoft-box-art-2160.png": [canvas(2160, 2160, 1500), 2160], "microsoft-poster-1440x2160.png": [canvas(1440, 2160, 1050), 1440, 2160],
  };
  for (const [file, [source, width, height]] of Object.entries(pictures)) writeFileSync(join(listings, file), await png(source, width, { height, opaque: file !== "transparent-1024.png" }));
  console.log(`listings: ${Object.keys(pictures).length} pictures`);
}
await browser.close();
