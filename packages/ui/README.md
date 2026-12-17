# @thenexlabs/ui

React 18 primitives for every NEX site, styled with Tailwind classes from the `@thenexlabs/tokens` preset. The components contain no colours or sizes of their own. Brand (`data-brand`) and mode (`data-theme`) come entirely from tokens.

## Components

| Component | Status |
|---|---|
| `Button` | ✅ |
| `Badge` | ✅ |
| `Input`, `Field` | ✅ |
| `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardBody`, `CardFooter`) | ✅ |
| `Modal` (Radix Dialog: focus trap, Esc, aria) | ✅ |
| `Toast` (`<Toaster />` + `toast()`) | ✅ |
| `Table` (`TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell numeric`, `TableCaption`) | ✅ |
| `SegmentedControl` | ✅ (0.2.0) |
| `Tabs` (`TabPanel`, `tabPanelProps`) | ✅ (unreleased) |
| `Switch` | ✅ (unreleased) |
| `Select` | ✅ (unreleased) |
| `Skeleton` (`SkeletonText`, `LoadingRegion`) | ✅ (unreleased) |
| `useConfirm` (`ConfirmHost`, `askConfirm`, `askNotice`) | ✅ (unreleased) |

## Setup in a site

1. Install both packages (GitHub Packages; see the tokens README for `.npmrc`):
   ```bash
   yarn add @thenexlabs/tokens @thenexlabs/ui
   ```
2. Configure Tailwind. Use the NEX preset, and **scan this package** so Tailwind generates the classes it uses:
   ```js
   // tailwind.config.js
   module.exports = {
     presets: [require("@thenexlabs/tokens/tailwind")],
     content: [
       "./src/**/*.{ts,tsx}",
       "./node_modules/@thenexlabs/ui/dist/**/*.{js,mjs}",
     ],
   };
   ```
3. Import `@thenexlabs/tokens/tokens.css` once in your root layout.

## Button

```tsx
import { Button } from "@thenexlabs/ui";
import Link from "next/link";

<Button>Request a demo</Button>                       {/* primary, md */}
<Button variant="secondary">Log in</Button>
<Button variant="ghost" size="sm">View controls</Button>
<Button variant="danger" loading>Revoking…</Button>
<Button asChild><Link href="/demo">Book a demo</Link></Button>
```

| Prop | Values | Default |
|---|---|---|
| `variant` | `primary` `secondary` `ghost` `danger` | `primary` |
| `size` | `sm` (32px) `md` (36px) `lg` (44px) | `md` |
| `loading` | Shows a spinner, sets `aria-busy`, disables the button | `false` |
| `asChild` | Renders the single child (for example a Next `<Link>`) with Button styling | `false` |

All native `<button>` props pass through. `type` defaults to `"button"`, not `"submit"`. Icons go in `children`; any `<svg>` is sized to 16px automatically.

**Depth (0.2.0).** `primary` and `danger` carry `shadow-key-accent` and `secondary` is a filled key (`bg-key shadow-key`, hover `bg-selected`). Every button moves down 1px while pressed. The brand's tokens decide what that looks like: NixGuard draws a raised key with a light top edge; NEX sets the shadows to nothing and `key` to its canvas, so its buttons look as before. Needs `@thenexlabs/tokens` 0.2.0.

**Rules:** use one `primary` per view. Don't override colours with `className`. If you need a new look, it's a new variant, added here in its own PR.

`buttonVariants({ variant, size })` returns the class string, for the rare element that can't be a Button. `cn()` merges classes and understands NEX class names. For example, `cn("rounded-control", "rounded-card")` gives `"rounded-card"`.

## Badge

```tsx
import { Badge } from "@thenexlabs/ui";

<Badge>Draft</Badge>                                 {/* neutral */}
<Badge tone="success" dot>Passing</Badge>
<Badge tone="warning">Evidence due</Badge>
<Badge tone="danger" dot>Failing</Badge>
<Badge tone="info" mono>CC6.1</Badge>
```

| Prop | Values | Default |
|---|---|---|
| `tone` | `neutral` `accent` `success` `warning` `danger` `info` | `neutral` |
| `dot` | Leading status dot in the tone colour (decorative, hidden from screen readers) | `false` |
| `mono` | Monospace with tabular figures, for codes and IDs (CVE IDs, control IDs, versions) | `false` |

Badges aren't interactive. For something clickable, use a Button.

**Rules:** status tones (`success`, `warning`, `danger`) are for status only. The label must make sense without colour, so write "Failing", not just a red dot.

## SegmentedControl

Two to five mutually exclusive choices that change what a view shows. A labelled group of toggle buttons (`aria-pressed`), so each choice is one Tab stop and announces whether it is on. Not for moving between pages (use links) or for form input (use radios).

```tsx
import { SegmentedControl } from "@thenexlabs/ui";

<SegmentedControl label="View" value={view} onValueChange={setView}
  options={[{ value: "graph", label: "Graph" }, { value: "table", label: "Table" }]} />
```

| Prop | Values | Default |
|---|---|---|
| `label` | The group's accessible name, for example `"View"` | (required) |
| `options` | `{ value, label, disabled? }[]` | (required) |
| `value`, `onValueChange` | The chosen value and its setter | (required) |
| `size` | `sm` (28px) `md` (32px) `lg` (36px, a comfortable touch target) | `md` |

The track is sunk (`bg-sunken shadow-well`); the chosen segment is `bg-selected shadow-selected` with an accent edge.

## Tabs

Switch between panels of one work area. A tablist with roving focus: Tab reaches the chosen tab; the arrow keys, Home and End move and choose, skipping disabled tabs. The chosen tab's words are in the text colour with an accent underline; the row scrolls sideways when it does not fit. Not for moving between pages (use links) or filtering one list (use `SegmentedControl`).

```tsx
import { Tabs, TabPanel } from "@thenexlabs/ui";

<Tabs id="training" label="Training views" value={view} onValueChange={setView}
  tabs={[{ value: "modules", label: "Modules" }, { value: "people", label: "People" }, { value: "reports", label: "Reports", disabled: !canSeeReports }]} />
<TabPanel tabsId="training" value={view}>…</TabPanel>
```

| Prop | Values | Default |
|---|---|---|
| `id` | Prefix for the tab and panel ids; pass the same one to `TabPanel` (or spread `tabPanelProps(id, value)` on your own element) | (required) |
| `label` | The tablist's accessible name | (required) |
| `tabs` | `{ value, label, disabled? }[]` | (required) |
| `value`, `onValueChange` | The chosen tab and its setter. With no tab chosen, the first enabled tab stays reachable | (required) |
| `size` | `sm`, `md` | `md` |

## Switch

Turns one setting on or off at once, with no Save button. A `button` with `role="switch"` and `aria-checked`. It draws its state in words (On / Off) so it reads without colour.

```tsx
import { Field, Switch } from "@thenexlabs/ui";

<Field label="Autopilot"><Switch checked={on} onCheckedChange={save} loading={saving} /></Field>
<Switch aria-label="Live feed" checked={live} onCheckedChange={setLive} stateLabels={["Live", "Paused"]} size="sm" />
```

| Prop | Values | Default |
|---|---|---|
| `checked`, `onCheckedChange` | The state and its setter | (required) |
| `loading` | A save is in flight: `aria-busy`, clicks ignored, but it keeps keyboard focus (`aria-disabled`, not `disabled`) | `false` |
| `stateLabels` | `[on, off]` words, or `false` for none | `["On", "Off"]` |
| `size` | `sm` (24px), `md` (32px) | `md` |

Give it a name with `Field`, a `<label htmlFor>` or `aria-label`; the state words are hidden from screen readers, which hear `aria-checked`. For a choice submitted with a form, use a checkbox.

## Select

Pick one of a list, styled like `Input`. It is the platform's own `<select>`: a listbox to every screen reader, the native picker on a phone, a form field, and it works inside `Field`. Use it when the choices are too many or too long for `SegmentedControl`.

```tsx
import { Field, Select } from "@thenexlabs/ui";

<Field label="Role" error={roleError}>
  <Select placeholder="Choose a role" value={role} onChange={(e) => setRole(e.target.value)}
    options={[{ value: "owner", label: "Owner" }, { value: "auditor", label: "Auditor" }]} />
</Field>
```

| Prop | Values | Default |
|---|---|---|
| `options` | `{ value, label, disabled? }[]`, or pass `<option>` / `<optgroup>` children | |
| `placeholder` | A first line shown while nothing is chosen, in the hint colour; it cannot be chosen again | |
| `invalid`, `mono` | As on `Input` | `false` |
| `wrapperClassName` | Classes for the wrapper (width, margin); `className` styles the select | |

`inputClasses` is the shared class string, so a Select and an Input side by side line up exactly.

## Skeleton and LoadingRegion

Placeholders shaped like the content that is loading, so nothing jumps when it arrives. The shapes are hidden from screen readers; `LoadingRegion` is a busy status region that says once what is loading. The pulse stops under reduced motion.

```tsx
import { LoadingRegion, Skeleton, SkeletonText } from "@thenexlabs/ui";

{controls ? <ControlList controls={controls} /> : (
  <LoadingRegion label="Loading controls" className="grid gap-3">
    <Skeleton className="h-9 w-40" />
    <SkeletonText lines={4} />
  </LoadingRegion>
)}
```

`Skeleton` takes `shape`: `block` (size it with classes), `text` (one line) or `circle`. `SkeletonText` takes `lines` (default 3; the last is shorter). Swap the region for the content rather than putting the content inside it: the content should not be a live region.

## useConfirm, ConfirmHost

The replacement for `window.confirm` and `window.alert`, drawn on `Modal`. Some embedded browsers dismiss the native dialogs silently, and they cannot say what the button does.

```tsx
import { useConfirm, ConfirmHost, askConfirm, askNotice } from "@thenexlabs/ui";

const { confirm, notify, dialog } = useConfirm();
if (!(await confirm({ title: "Delete this task?", body: "It cannot be restored.", confirmLabel: "Delete task", danger: true }))) return;
return <>{…}{dialog}</>;

// Or mount <ConfirmHost /> once beside <Toaster /> and ask from anywhere:
await askConfirm({
  title: "Revoke API key?", confirmLabel: "Revoke key", danger: true,
  action: async () => { const res = await revoke(); if (!res.ok) return "The key is in use by a running scan."; },
});
await askNotice({ title: "Export ready", body: "We emailed you the link.", tone: "success" });
```

| Option | What it does |
|---|---|
| `title`, `body` | The question and its detail (the dialog's name and description) |
| `confirmLabel` | Say what the button does ("Delete task"), never "OK". Default `Continue`, or `Close` for a notice |
| `cancelLabel` | Default `Cancel` |
| `danger` | The confirm button is drawn as danger |
| `notice`, `tone` | A result to acknowledge: one button. `tone="danger"` also announces the body (`role="alert"`) |
| `typeToConfirm` | `{ label, value }`: the confirm button stays disabled until `value` is typed (spaces around it ignored) |
| `action`, `failureText` | Runs the action inside the dialog. While it runs the button spins, Cancel is disabled, and Escape and outside clicks are ignored. Resolve to nothing to close; resolve to a string to show it and keep the dialog open for a retry (focus returns to the button). A rejection shows `failureText`, never the error's own message |

A second question replaces the first, which resolves `false`; unmounting resolves `false`. With no `ConfirmHost` mounted, `askConfirm` falls back to the browser's own dialogs (and resolves `false` for an `action`).

## Input, Card, Modal, Toast, Table

Since 0.2.0: `Input` is sunk (`shadow-well`), `Card` has `shadow-panel`, and `CardTitle` and `ModalTitle` use `font-title` (Bricolage Grotesque for NixGuard, the sans face for NEX).

```tsx
import {
  Field, Input, Card, CardHeader, CardTitle, CardBody, Table, TableHeader, TableBody,
  TableRow, TableHead, TableCell, Modal, ModalTrigger, ModalContent, ModalHeader,
  ModalTitle, ModalDescription, ModalFooter, ModalClose, Toaster, toast, Button,
} from "@thenexlabs/ui";

<Field label="API key" hint="Starts with nx_" error={err}><Input mono /></Field>

<Card interactive>
  <CardHeader><CardTitle>SOC 2</CardTitle></CardHeader>
  <CardBody>…</CardBody>
</Card>

<Table>
  <TableHeader><TableRow><TableHead>Control</TableHead><TableHead numeric>Evidence</TableHead></TableRow></TableHeader>
  <TableBody><TableRow><TableCell>CC6.1</TableCell><TableCell numeric>42 / 42</TableCell></TableRow></TableBody>
</Table>

<Modal>
  <ModalTrigger asChild><Button variant="danger">Rotate key</Button></ModalTrigger>
  <ModalContent size="sm">
    <ModalHeader><ModalTitle>Rotate API key?</ModalTitle><ModalDescription>The old key stops working immediately.</ModalDescription></ModalHeader>
    <ModalFooter>
      <ModalClose asChild><Button variant="secondary">Cancel</Button></ModalClose>
      <Button variant="danger">Rotate</Button>
    </ModalFooter>
  </ModalContent>
</Modal>

// root layout, once:
<Toaster />
// anywhere:
toast.success("Evidence uploaded");
toast.danger("Scan failed", { description: "Retry in a minute." });
```

## Develop

```bash
npm install
npm run typecheck && npm test && npm run build
```

Next.js App Router: the bundle starts with `"use client"`, so these components can be imported from Server Components.
