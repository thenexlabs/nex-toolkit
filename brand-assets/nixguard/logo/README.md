# The NixGuard logo

One master, `logo.mjs`. Every copy in every repository and store is made from it.

| File | Use |
|---|---|
| `logo.mjs` | The master: the shape, the colours and the strength of the glow |
| `build.mjs` | Makes every copy |
| `check-logo.mjs` | Copied into each repository; its tests run it |
| `logo.svg`, `logo-1024.png` | The logo alone: dark grounds only |
| `logo-tile.svg`, `logo-tile-1024.png` | On a black square: app icons, stores, directories, profile pictures |
| `logo-tile-rounded.svg` | On a black tile with round corners: light grounds |
| `logo-solid-on-dark.svg`, `logo-solid-on-light.svg` | One colour, only where nothing else is possible |

## Change it

```bash
node brand-assets/nixguard/logo/build.mjs --workspace <folder with every repository side by side>
node brand-assets/nixguard/logo/build.mjs --listings <folder for the store and directory pictures>
```

Then open a pull request in each repository that changed. Needs Node 24 and Playwright with Chromium.

## Where it comes from

The original is a PNG from 2024 (1039 px, `wazuh-initial-setup/logo.png` in the server scripts). On
2026-12-31 it was measured and redrawn as strokes, so that it is sharp at any size; drawn over the
original at 1040 px, the average difference is 2.9 of 255 levels per channel. The glow is stacked
strokes and not a filter, because sharp, React Native and the social-image generator do not all draw filters.

Between October and December 2026 the site, the phone app and the browser tabs used the same ring in
solid Emerald. `check-logo.mjs` finds that version if it comes back.

## What it does not reach

Places that hold their own upload have to be changed there: the app stores, the Chrome Web Store, sign-in
consent screens, social profiles and directories.
