# Building and sharing design systems: state of the art, December 2026

Researched 2026-12-26. Labels:

- **[V]** verified in a primary source (link given) or with `npm view` / `gh api`.
- **[T]** tested in a throwaway prototype on this machine (node 26.15.1, pnpm 12.9.0, bun 1.5.0).
- **[A]** assumption or judgement.

`000-owner-decisions.md` is taken as given (Base UI only, web only, private, two designs).

> **Corrected on 2026-12-26 by the completeness review.** The first version chose one component package per design. That breaks owner decision 4 (one library, one public API, pages written once). Sections 1, 2, 5, 6, 7, 9 and 10 now follow decision 4. `00-synthesis.md` has the full contract and the prototype result.

 `consumers.md` is used for facts about the consuming projects. `@helico-tech` is used as npm scope because GitHub Packages needs scope = account owner (`consumers.md` section 3).

---

## 1. Decisions

| Topic | Decision | Main reason |
|---|---|---|
| Architecture | **One component package `ui`** (Base UI + own `core` hooks, stable slots, no visual CSS) and **one design package per look** (tokens, component CSS, icons, motion, default options) | Owner decision 4. Real anatomy differences go through CSS on slots and typed design options, not through other props (section 2) |
| Behaviour | `@base-ui/react` 1.10.0 | Stable since Dec 2025, monthly releases, default in shadcn/ui, used by Cloudflare's Kumo |
| Component styling | **Plain CSS per component**, prefixed classes, `data-*` states, inside `@layer components.<design>`, scoped by `[data-design]`. No Tailwind inside the packages | Removes three silent failure modes with Tailwind consumers (section 4). Differs from `consumers.md`, see the note there |
| Tailwind | Optional bridge file `tailwind.css` (`@theme inline`) for the app's own markup | All React consumers use Tailwind 4 |
| Tokens | DTCG 2025.10 JSON + resolver, **Terrazzo 2.11**, own 15-line `light-dark()` emitter | Style Dictionary does not fully support 2025.10 yet |
| Distribution | **Two channels from one source:** shadcn GitHub registry (copy) for public apps, GitHub Packages (npm) for private apps | Public repos cannot depend on private packages |
| Build | tsdown 0.23, unbundled ESM, React Compiler, `lightningcss` for CSS, `publint --strict` + attw | tsup is unmaintained; tsdown's own CSS support is experimental |
| Versioning | Changeset files through pnpm's built-in `pnpm change` / `pnpm version -r` | Same file format as Changesets, one tool fewer |
| Workshop | Storybook 11.1 (stories = docs + interaction tests + axe + agent manifest) | One source for four uses; tested with the whole stack |
| Pages | Own Vite showcase app; Playwright for page screenshots | Storybook is poor at full applications [A] |
| Lint/format | oxlint + oxfmt | `typescript-eslint` does not accept TypeScript 7 |
| Agents | Short `AGENTS.md` index with every design, generated component reference, a skill, Storybook MCP while developing | Index in context beat skills in Vercel's evals |

---

## 2. Architecture: one library, many designs

### Options

| Option | Result | Verdict |
|---|---|---|
| A. One component package, themes by tokens | Cheapest. Every difference that is not a value becomes a prop, a slot or a hack. Second design looks like a recoloured first | Not enough alone |
| **B+. One component package with stable slots; each design supplies tokens, CSS, icons, motion and typed options** | One API, pages written once. Pop-up button vs dropdown and sheet vs centred dialog become design options. Tested, see below | **Yes** (owner decision 4) |
| C. Shared behaviour, separate component package per design | Most visual freedom, but app code changes with the design and every page is written twice | No, breaks owner decision 4 |
| D. Two unrelated repos | Best freedom, everything done twice: data table, virtualisation, canvas, tests | No |

What a design must be able to change beyond token values [A]:

| Part | Cupertino | Cloudflare-like |
|---|---|---|
| Surfaces | macOS 15: solid unified toolbar, bordered controls with a soft shadow, plain blur in sidebar and menus. No Liquid Glass | Flat, hairline borders |
| Select | Pop-up button; the menu opens with the current item over the control | Dropdown below the trigger |
| Dialog | Sheet attached to the window, or a small alert | Centred dialog, page overlay |
| App frame | Window: traffic-light area, unified toolbar, source list, inspector | Web app: top bar, nav sidebar, breadcrumbs, page header |
| Table | Alternating rows, column headers with resize, inactive-window selection colour | Dense web table, row links, filters, paging |
| Window focus | Selection and controls turn grey in an inactive window | Not present |
| Feedback | Few toasts, inline state, badges | Toasts, banners |

### Rules

1. `ui` holds every component, its props, DOM, `data-slot` names, state attributes and behaviour. It ships **no visual CSS**; only structural CSS that behaviour needs (virtual rows, split panes).
2. A design package never contains a component that app code imports. It exports CSS and one typed `DesignDefinition` object (icons, motion, options).
3. A design changes a component in this order: token, CSS on slots, design option, icon. A new option is a change in `ui` and must have a value in every design.
4. **One name per concept** in app code: `Select`, `Dialog`, `Sidebar`, `AppShell`, `PageHeader`. Mac words (pop-up button, source list, sheet) appear only inside the Cupertino package.
5. Pages are written once. Differences in page layout live in shell and composite components (`AppShell`, `PageHeader`, `Wizard`), chosen by design options.
6. Scope is `[data-design="x"]` on the provider element, with portals mounted inside it. Two designs can then live in one document; screenshots still use one design per page.
7. Do not name the second design "Cloudflare" or use its logo; it is inspired by it. [A]

**Tested [T, Chromium 161 and WebKit 27.2, `style-src 'self'`]:** one page with `Select` and `Dialog` from one component file, rendered at the same time under two designs, one of them forced dark. The Cupertino option `overlapTrigger` puts the selected item exactly over the button (text centres equal to 0.0 px, through Base UI's `alignItemWithTrigger`); the other design opens below with a 4 px gap. Size, radius, colour and dialog form differ per design, portals keep scope and scheme, and there were no CSP or console errors. Not tested: shell, sidebar, table and the full inventory.

### What Base UI 1.10 covers

[V] <https://base-ui.com/llms.txt>. Components: Accordion, Alert Dialog, Autocomplete, Avatar, Button, Checkbox (Group), Collapsible, Combobox, Context Menu, Dialog, Drawer, Field, Fieldset, Form, Input, Listbox (preview), Menu, Menubar, Meter, Navigation Menu, Number Field, OTP Field, Password Field (preview), Popover, Preview Card, Progress, Radio, Scroll Area, Select, Separator, Slider, Switch, Tabs, Toast, Toggle (Group), Toolbar, Tooltip. Utilities: `useRender`, `mergeProps`, CSP Provider, Direction Provider.

**Gaps to fill in `core`:**

| Gap | Build on | Version [V] |
|---|---|---|
| Data table (sort, select, resize, pin) | `@tanstack/react-table` (**v9**: v8 examples and agent memory are outdated) | 9.3.8 |
| Virtual lists and rows | `@tanstack/react-virtual` | 3.15.4 |
| Split view / resizable panes | `react-resizable-panels` | 4.28.1 |
| Tree / outline view | own, on the shared selection model | - |
| Selection model (click, shift, cmd, arrows, type-ahead) | own | - |
| Command palette | Base UI Autocomplete in Dialog (`cmdk` brings Radix) | - |
| Date picker | `react-day-picker` (Kumo uses 9.x) | 10.0.3 |
| Drag and drop | `@atlaskit/pragmatic-drag-and-drop` | 4.0.2 |
| Canvas viewport (pan, zoom, hit test) | own | - |
| Charts | own SVG marks on `d3-scale`, `d3-shape`, `d3-array` (measured in `complex-pages.md` 3.2); optional entry | 4.0.3, 3.2.1, 3.2.5 |

Heavy parts are separate entry points (`./table`, `./chart`, `./canvas`) with optional peers, so a consumer that wants a button does not install a chart library.

### Primitives compared (for the record)

| | Base UI | React Aria Components | Radix | Ark UI |
|---|---|---|---|---|
| Version | 1.10.0 (2026-12-18) | 1.23.0 (2026-12-02) | `radix-ui` 1.10.0 (2026-12-26) | 5.40.3 (2026-12-10) |
| Licence | MIT | Apache-2.0 | MIT | MIT |
| npm downloads, last week | 36.1 M | 8.5 M | 32.3 M | 1.5 M |
| GitHub stars | 11.7 k | 16.2 k (react-spectrum) | 19.9 k | 5.5 k |
| Frameworks | React 17+ | React 16.8+ | React | React, Solid, Vue, Svelte |
| Table, tree, grid list | no | **yes**, plus virtualiser and drag and drop | no | tree only |
| Date and colour pickers | no | **yes** | no | **yes** |
| Combobox | yes | yes | no | yes |
| State | Active, stable since 2025-12-11 | Mature, broad | Active again: several releases in Dec 2026 | Active, state-machine based (Zag) |

All numbers [V] (npm registry, npm downloads API, `gh api`, project docs). React Aria has the widest coverage; the cost of choosing Base UI is the gap table above. Evidence for Base UI: shadcn/ui made it the default on 2026-07-02 (<https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default>), and `@cloudflare/kumo` 2.22 depends on `@base-ui/react ^1.9.0`. The old name `@base-ui-components/react` is dead.

---

## 3. Tokens

**Spec** [V]: the Design Tokens Community Group's first stable version is **2025.10**, and the site still presents it as current. Modules: Format, Color, Resolver. It is a Community Group report, not a W3C Standard. <https://www.designtokens.org/tr/2025.10/format/>, <https://www.designtokens.org/tr/2025.10/resolver/>

Key points:
- Files: `*.tokens.json`, `*.resolver.json`. Colour is an object: `{"colorSpace":"oklch","components":[0.6,0.21,257],"alpha":1}`. Dimension: `{"value":4,"unit":"px"}`.
- A resolver has `sets`, `modifiers` (with `contexts` and `default`) and `resolutionOrder`; `version` must be `"2025.10"`. Later entries win.

**Tool** [V]:

| | Terrazzo 2.11.0 | Style Dictionary 5.8.1 |
|---|---|---|
| 2025.10 | Resolver is the documented theming method | "latest format 2025.10 does not have full support yet" ([docs](https://styledictionary.com/info/dtcg/)); issue 1590 is open |
| Output | CSS, Tailwind v4, JS, Sass, Swift (0.3) | Widest range of platforms |
| Risk | 517 stars; one person wrote most commits | 5.0 k stars, 3 M downloads a week |

Choose Terrazzo. The risk is contained because the source is standard JSON and the emitter is ours. (Terrazzo's Getting Started page still says resolvers are "coming in 2.0"; that text is stale, the feature works. [T])

**Token layers.** Each design owns its values. The *names* of the public semantic tokens (`--ui-*`) are a contract defined by `ui`: canvas, charts, `Prose` and app code read them, so every design must define all of them. A design may add private tokens (`--cup-*`, `--sy-*`).
1. *Base*: palette, spacing, radii, type scale, durations.
2. *Semantic*: `label`, `label-secondary`, `window`, `control`, `accent`, `separator`.
3. *Component*: only when a component really deviates.

### Emit `light-dark()`, not one block per mode

Terrazzo's CSS plugin writes the full token set again for each mode and has no `light-dark()` output [T]. With `light-dark()`, system mode, forced mode and nested dark regions all follow from the one property `color-scheme`. Kumo does the same. Working config [T]:

```ts
// packages/design-cupertino/terrazzo.config.ts (the prototype used the prefix below; public tokens get --ui-)
import { defineConfig, type Plugin } from '@terrazzo/cli';
import css from '@terrazzo/plugin-css';

const prefix = (id: string) => `--cup-${id.replace(/\./g, '-')}`;
const modes = ['light', 'dark'] as const;

function lightDark(): Plugin {
  return {
    name: 'light-dark',
    enforce: 'post',
    async build({ getTransforms, outputFile }) {
      const [l, d] = modes.map((mode) => new Map(getTransforms({ format: 'css', input: { mode } }).map((t) => [t.token.id, t])));
      const out: string[] = [];
      for (const [id, a] of l!) {
        const b = d!.get(id)!;
        // '.' holds the complete value of composite tokens. Wide-gamut colours give { srgb, p3, rec2020 }: handle before using P3.
        const s = (t: typeof a) => (typeof t.value === 'string' ? t.value : ((t.value as Record<string, string>)['.'] ?? JSON.stringify(t.value)));
        if (s(a) !== s(b) && a.token.$type !== 'color') throw new Error(`${id}: only colors may differ by mode`);
        out.push(`  ${prefix(id)}: ${s(a) === s(b) ? s(a) : `light-dark(${s(a)}, ${s(b)})`};`);
      }
      outputFile('tokens.css', `:root {\n  color-scheme: light dark;\n${out.join('\n')}\n}\n[data-mode="light"] { color-scheme: light; }\n[data-mode="dark"] { color-scheme: dark; }\n`);
    },
  };
}

export default defineConfig({
  tokens: ['./tokens/cupertino.resolver.json'],
  outDir: './tokens/out/',
  plugins: [
    css({ skipBuild: true, variableName: (t) => prefix(t.id), permutations: modes.map((mode) => ({ input: { mode }, prepare: (c: string) => c })) }),
    lightDark(),
  ],
});
```

For the repo, change the emitted selector from `:root` to `[data-design="cupertino"]`, so two designs can share a document. The scheme attribute is `data-scheme` (see `00-synthesis.md`), not `data-mode`.

Shadows that differ per mode: use a colour token inside one shared shadow geometry. High contrast: a second modifier, emitted under `@media (prefers-contrast: more)`.

**Trap [T, Chrome 159 and WebKit 27.2]:** do **not** register colour tokens with `@property` (`syntax: '<color>'`). A registered `light-dark()` value is resolved where it is declared, so a nested `[data-mode="dark"]` region stays light. Unregistered variables work. Keep Terrazzo's `propertyDefinitions` off and register only variables that are animated. Re-tested in Chromium 161 and WebKit 27.2 with the same result.

**Reading tokens in JavaScript** (canvas, embedded frames) does not need registration: put a hidden child with `color: var(--token)` in the scope and read `getComputedStyle(child).color`. It returns the resolved colour and follows a nested scheme in both engines [T]. `fillStyle = 'light-dark(...)'` works in Chromium but not in WebKit [T].

---

## 4. CSS architecture

### Plain CSS in cascade layers

```css
/* src/button/button.css: every file starts with the layer order */
@layer theme, base, components, utilities;
@layer components.cupertino {
  .cup-Button { color: var(--cup-label); border-radius: 6px; }
  .cup-Button[data-variant="default"] { background: var(--cup-accent); }
  .cup-Button:active { filter: brightness(.9); }
}
```

Tested against Tailwind 4.3.5 in Chrome and WebKit [T]:

| Case | Result |
|---|---|
| Design imported after `tailwindcss` | Utility classes override the design, design overrides preflight |
| Design imported **before** `tailwindcss` | Same, because of the first `@layer` line |
| Component CSS imported from JS, bundled by `bun build` | Works |
| `className="rounded-none"` on a design button | Wins without `tailwind-merge` |
| Consumer resets `--color-*: initial` **after** the import | Components survive; only bridge utilities disappear |

**Decided: plain CSS** (see `00-synthesis.md`). **This differs from `consumers.md`** (section 1, "one component stack: Tailwind + cva"). Reasons: that survey found three failures without any warning: no `@source` means no component CSS, a late theme reset removes the colours, and `tailwind-merge` drops custom text sizes. Plain CSS has none of them. It also serves the non-React consumers, and stacked materials, pseudo-elements and state combinations are easier to read as CSS. Cost: the source looks different from the apps' own Tailwind kits. If the owner prefers one style everywhere, Tailwind inside the components is viable (Kumo does it), with `@source` and import order documented.

### Tailwind bridge (optional file) [T]

```css
/* tailwind.css */
@theme inline {
  --color-background: var(--cup-window);
  --color-foreground: var(--cup-label);
  --color-primary: var(--cup-accent);
  --radius-control: var(--cup-radius-control);
}
```

`inline` is required: utilities then use the variable directly and follow a nested mode. Use the shadcn names, as the consuming apps do. Never ship preflight or namespace resets.

Consumer CSS:

```css
@import "tailwindcss";
@theme { --color-*: initial; }                       /* optional, always before the design */
@import "@helico-tech/design-cupertino/styles.css";
@import "@helico-tech/design-cupertino/tailwind.css";       /* optional */
```

### Which platform features are safe

[V] from the `web-features` 3.51.0 package (Baseline data).

| Use freely (Baseline widely available) | Use (newly available) | Enhancement only |
|---|---|---|
| `light-dark()`, `oklch()`, `color-mix()`, container size queries, cascade layers, nesting, `:has()`, subgrid, `<dialog>`, `inert`, `linear()` easing, `prefers-contrast` | relative colour (2024-09), `@property` (2024-07), `backdrop-filter` (2024-09), `@starting-style` (2024-08), popover (2025-01), view transitions (2025-10; cross-document 2026-12-08), `scrollbar-color` (2025-12), `@scope` (2026-03), `contrast-color()` (2026-04), style queries (2026-05), `field-sizing` (2026-06), `text-box` (2026-08), scroll-driven animations (2026-10), **anchor positioning (2026-12-08)** | `corner-shape: squircle` (Chrome 139, Safari 27.3; no Firefox), CSS `if()` and `@function` (no Firefox), customizable `<select>` (no Firefox), `interpolate-size` (Chrome only), `prefers-reduced-transparency` (Chrome only), WebGPU (no Firefox) |

Consequences:
- **Do not use `corner-shape: squircle` for Cupertino.** It is up to 2.5 px off Apple's curve at radius 16 (`macos-hig.md` 6.2). Use plain `border-radius` (0.2 px off); `superellipse(1.37)` with radius x 1.23 is optional for windows only.
- **`prefers-reduced-transparency` does not exist in Safari**, so a Mac user's system setting is not visible there. Cupertino also needs an explicit `data-transparency="reduced"` switch.
- Anchor positioning is only weeks old as Baseline. Let Base UI position popups (it uses Floating UI); do not write a second system.
- Animate popups with Base UI's `data-starting-style` / `data-ending-style`. View transitions only for page and pane changes in the showcase.
- Container queries for component layout, media queries only for the app frame.
- Honour `prefers-reduced-motion`, `prefers-contrast` and `forced-colors` in both designs.
- Browser target: current Chromium and WebKit; Firefox works with fallbacks.

---

## 5. Distribution

### Options for one developer

| Channel | Public app | Private app | Verdict |
|---|---|---|---|
| **shadcn GitHub registry** (this private repo) | **yes**, code is copied in | yes | **Channel 1** |
| **GitHub Packages** (npm) | no, outsiders and their CI cannot install | yes, real semver updates | **Channel 2**, set up when a private consumer exists |
| Git dependency | no | broken, see below | **No** |
| Packed `.tgz` committed in the consumer | yes | yes | Emergency only |
| `pnpm link` / `link:` | no, local only | local development | Use while co-developing |
| Public npm | yes | yes | Best answer once the owner opens the repo |

### Why no git dependencies [T, pnpm 12.9]

- `github:owner/repo#tag&path:/packages/x` **installs successfully with no `dist`**, only `package.json`. No warning.
- With a `prepare` script: `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED` until the consumer adds an `allowBuilds` entry.
- With `dist` committed: install fails on `workspace:*` dependencies ("Cannot resolve package from workspace"). `pnpm pack` and `pnpm publish` replace `workspace:*` by a real version; git does not.

### Channel 1: shadcn registry from the private repo

Since August 2026 the CLI reads private repos. [V] <https://ui.shadcn.com/docs/registry/github>
- Needs `registry.json` at the repo root. No server, no build step: files are read **as they are in git**.
- Locally it uses the `gh` login. In CI: `GH_TOKEN`, a fine-grained token with *Contents: read-only*.
- Pin with `#v1.2.0` or a commit. **Refs are not inherited by `registryDependencies`**; pinned installs need pinned dependencies.
- Dependencies in the same repo use the full address `owner/repo/item`.
- Max 5 MiB per file, no symlinks.

```bash
gh auth login      # once
npx shadcn@latest add <owner>/<repo>/cupertino-button#v0.3.0
npx shadcn@latest add <owner>/<repo>/cupertino-button --diff    # later: see the update before taking it
```

Tested locally with shadcn 4.24.1 (`build`, `registry validate`, `add` from built JSON) [T]:
- `.tsx` + `.css` + a `core` hook + tokens land in the right folders. `target: "@ui/cupertino/button.tsx"` works. In the repo use one own folder for both designs, `@ui/ds/`, so app imports do not change with the design and existing `ui/button.tsx` files are not overwritten.
- An import written as `@/registry/core/use-x` becomes `@/hooks/use-x` in the consumer.
- `search` and `add` from a **public** GitHub registry address worked with 4.24.1, including a `.css` file [T, review].
- **Not tested:** `add` from a real private GitHub repo. The docs say it reads through `gh`; the login here has the `repo` scope that needs [V].

Because files are read raw, imports such as `@helico-tech/core/...` would arrive unusable. So generate a **committed** `registry/` folder:

```
pnpm gen:registry
  packages/*/src  ->  registry/<design>/...      (imports of core rewritten to @/registry/core/...)
                  ->  registry/<design>/registry.json, included by the root registry.json
CI: run it again, then `git diff --exit-code registry/`, then `shadcn registry validate ./registry.json`
```

```jsonc
// registry/cupertino/registry.json (paths are relative to this file)
{ "$schema": "https://ui.shadcn.com/schema/registry.json",
  "items": [{
    "name": "cupertino-button", "type": "registry:ui",
    "description": "Mac push button. Use variant=default for the one Return-key action.",
    "dependencies": ["@base-ui/react@^1.10.0"],
    "registryDependencies": ["<owner>/<repo>/cupertino-tokens"],
    "files": [
      { "path": "button.tsx", "type": "registry:ui", "target": "@ui/ds/button.tsx" },
      { "path": "button.css", "type": "registry:file", "target": "@ui/ds/button.css" } ] }] }
```

With one library, the generator writes one item per component and design: the shared `button.tsx` from `ui` plus `button.css` from the design. App code is the same for both, so changing design later means adding the other design's items.

Item kinds: single components, one `cupertino` item with everything, page blocks (`mail-layout`, `settings-window`), and an agent item (docs and skill).

**Copied code becomes public in public apps.** Choose a licence for it first.

### Channel 2: GitHub Packages

[V] <https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry>
- Needs a **classic** token; fine-grained tokens do not work. Installing always needs `read:packages`.
- Free plan: 500 MB storage (shared with Actions artifacts), 1 GB transfer a month. Downloads in Actions with `GITHUB_TOKEN` are free.
- A new package is private; linked to a repo it inherits the repo's access.
- The current `gh` login has no packages scope [V].

```jsonc
// each published package.json
"repository": { "type": "git", "url": "git+https://github.com/<owner>/<repo>.git", "directory": "packages/design-cupertino" },
"publishConfig": { "registry": "https://npm.pkg.github.com" }
```

```yaml
# .github/workflows/release.yml, run by hand
name: release
on: workflow_dispatch
permissions: { contents: read, packages: write }
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v7
        with: { node-version: 24, registry-url: https://npm.pkg.github.com }
      - run: pnpm install --frozen-lockfile
      - run: pnpm ci:all
      - run: pnpm publish -r --no-git-checks
        env: { NODE_AUTH_TOKEN: "${{ secrets.GITHUB_TOKEN }}" }
```

Consumer:

```ini
# ~/.npmrc (secret, never in a repo)
//npm.pkg.github.com/:_authToken=<classic token with read:packages>
# project .npmrc for npm and bun
@helico-tech:registry=https://npm.pkg.github.com
```
```yaml
# pnpm 12 consumer: pnpm-workspace.yaml instead of the project .npmrc
registries:
  https://npm.pkg.github.com/:
    scopes: ["@helico-tech"]
```

The workflow and consumer config follow the docs but were not run (publishing would create remote state). pnpm 12 waits 24 hours before it installs a new version (`minimumReleaseAge: 1440` by default); consumers need `minimumReleaseAgeExclude: ['@helico-tech/*']` to get a release at once. [V for the settings, A for the pattern]

---

## 6. Package setup

### package.json [T with publint and attw]

Tested as a component package. In the repo the component entries belong to `@helico-tech/ui`; `styles.css`, `tokens.css` and `tailwind.css` plus a `.` entry with the `DesignDefinition` belong to each `@helico-tech/design-*` package, which has `ui` as a peer.

```jsonc
{
  "name": "@helico-tech/ui",
  "version": "0.1.0",
  "type": "module",
  "sideEffects": ["**/*.css"],
  "files": ["dist", "skills", "AGENTS.md"],
  "exports": {
    ".":              { "@helico-tech/source": "./src/index.ts",        "types": "./dist/index.d.ts",        "default": "./dist/index.js" },
    "./button":       { "@helico-tech/source": "./src/button/index.ts", "types": "./dist/button/index.d.ts", "default": "./dist/button/index.js" },
    "./styles.css":   "./dist/styles.css",
    "./tokens.css":   "./dist/tokens.css",
    "./tailwind.css": "./dist/tailwind.css",
    "./package.json": "./package.json"
  },
  "dependencies": { "@base-ui/react": "^1.10.0", "@helico-tech/core": "workspace:^" },
  "peerDependencies": { "react": "^19.0.0", "react-dom": "^19.0.0" },
  "scripts": { "build": "tz build && tsdown && node scripts/css.mjs && publint --strict" }
}
```

- **ESM only.** All consumers are ESM; attw profile `esm-only`.
- The custom condition `@helico-tech/source` gives the showcase and Storybook source with hot reload and no build. Set it in Vite `resolve.conditions` (keep the default conditions) and tsconfig `customConditions`. Published consumers never see it.
- **CSS is one `styles.css`** (tokens + all components), not imported from JS. Package JS without CSS imports runs in every bundler, in Node and in SSR. The registry copy does import its own `.css` file.
- No `postinstall` or `prepare`: consumers block scripts, and pnpm 12 fails the install on unreviewed scripts by default.
- When co-developing with `link:`, set `resolve.dedupe: ['react', 'react-dom', '@base-ui/react']` in the consumer's Vite config. [A]

### Build [T]

```ts
// tsdown.config.ts
import pluginBabel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/*/index.ts'],
  unbundle: true,            // one file per module: tree-shaking and "use client" stay correct
  format: 'esm',
  platform: 'neutral',
  dts: true,                 // fast path through isolatedDeclarations
  sourcemap: true,
  attw: { profile: 'esm-only', level: 'error' },
  plugins: [pluginBabel({ presets: [reactCompilerPreset()] })],
});
```

```js
// scripts/css.mjs, runs AFTER tsdown because tsdown cleans dist
import { bundleAsync } from 'lightningcss';
import fs from 'node:fs';
const { code } = await bundleAsync({ filename: 'src/styles.css' });   // resolves @import ... layer(...)
fs.writeFileSync('dist/styles.css', code);
fs.copyFileSync('tokens/out/tokens.css', 'dist/tokens.css');
fs.copyFileSync('src/tailwind.css', 'dist/tailwind.css');
```

Findings:
- `'use client'` stays at the top of each client file with `unbundle: true`. Rolldown prints `MODULE_LEVEL_DIRECTIVE` warnings anyway; the output is correct. Assert it in a test instead of trusting the log.
- React Compiler output is present (`react/compiler-runtime`, built into React 19). React recommends that libraries ship compiled code: <https://react.dev/reference/react-compiler/compiling-libraries>. Test compiled and uncompiled.
- tsdown's `publint: true` runs **before** the CSS step and fails on the missing `styles.css`. Run `publint` as the last command.
- tsdown's own CSS pipeline (`@tsdown/css`) is documented as experimental. Not needed.
- tsup's README: "not actively maintained anymore ... use tsdown". Vite library mode works too (Kumo), but has no built-in `.d.ts`, publint or attw. [A for the comparison]
- `isolatedDeclarations` needs explicit return types on exports, and catches accidental API.

### tsconfig base

`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `isolatedDeclarations`, `noUnusedLocals`, `noUnusedParameters`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `target: "es2023"`. Copied source must compile under the consumers' strict settings.

### TypeScript 7

7.1.2 is current, native compiler. `typescript-eslint` 8.77 still requires `typescript <6.1.0` [V], so ESLint with types is out. Use oxlint (1.99, type-aware through `oxlint-tsgolint`). tsdown, attw, Storybook 11.1 and Vitest 5.1 work with TS 7.1.2 [T].

### pnpm 12

```yaml
# pnpm-workspace.yaml
packages: [packages/*, apps/*]
catalog:
  react: ^19.3.1
  react-dom: ^19.3.1
  '@base-ui/react': ^1.10.0
  typescript: ^7.1.2
allowBuilds:              # without this the install FAILS (ERR_PNPM_IGNORED_BUILDS) [T]
  esbuild: true
  '@parcel/watcher': false
versioning:
  changelog: { storage: repository }
```

pnpm no longer reads settings from `package.json`, and non-auth settings do not belong in `.npmrc`. [V]

### Versioning

`pnpm change` writes `.changeset/*.md` (Changesets format), `pnpm version -r` bumps versions and changelogs, `pnpm publish -r` publishes. [V] <https://pnpm.io/versioning> In the test a minor in `core` gave a patch in `cupertino` in the release plan [T]; the applying step needs a clean git tree and was not run. If it disappoints, `@changesets/cli` 3.2.0 reads the same files (v3 renamed `tag` to `git-tag`; `version` exits 1 when there is nothing to release).

Independent versions per package. Git tag `vX.Y.Z` on the repo for registry pins. Stay on 0.x until two real apps use it.

**No Turborepo or Nx.** Four or five packages build in seconds with `pnpm -r`. Add it when CI is slow. [A]

---

## 7. Workshop and tests

### Storybook 11.1

[V] 11.0 and 11.1 shipped in December 2026. Needs Node 22.12+, TS 5.9+, Vite 6.3+, React 18+. The old test runner is gone; tests run through the Vitest addon. 11.1 adds TS 7.1 docgen. Alternatives: Ladle 5.1 (last release Nov 2025), Histoire 1.0 beta.

The full combination ran here: Storybook 11.1.0, Vitest 5.1.2, Vite 8.4.6, TypeScript 7.1.2, React 19.3.1, Playwright 1.66.1, stories in **Chromium and WebKit**, axe failing the run on a low-contrast story, and an agent manifest in the static build (`manifests/components.json` with the JSDoc text). [T]

```ts
// .storybook/preview.tsx
import { definePreview } from '@storybook/react-vite';
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
export default definePreview({ addons: [addonA11y(), addonDocs()], parameters: { a11y: { test: 'error' } } });

// button.stories.tsx
import preview from '../.storybook/preview';
import { expect, fn } from 'storybook/test';
const meta = preview.meta({ component: Button, args: { children: 'Save', onClick: fn() } });
export const Push = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
});
```

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const browser = (names: ('chromium' | 'webkit')[]) => ({
  enabled: true, headless: true, provider: playwright(), instances: names.map((browser) => ({ browser })),
});
export default defineConfig({ test: { projects: [
  { plugins: [storybookTest({ configDir: '.storybook' })], test: { name: 'stories', browser: browser(['chromium', 'webkit']) } },
  { plugins: [react()], test: { name: 'visual', include: ['src/**/*.vis.test.tsx'], browser: browser(['webkit', 'chromium']) } },
] } });
```

Do not call `setProjectAnnotations` in a setup file (Storybook 11 breaking change).
One Storybook in `packages/ui`: each story is written once. A `design` global wraps it in `DesignProvider`, and Vitest runs the stories once per design as separate projects [A, not tested].

### Test layers

| Layer | Tool | What |
|---|---|---|
| Token rules | Vitest (node) | Contrast of every allowed text/ground pair: 4.5:1 text, 3:1 controls, both modes |
| Pure logic in `core` | Vitest (node), `fast-check` | Selection model, viewport maths, formatting |
| Component behaviour + axe | Storybook stories via Vitest browser mode | Keyboard, focus, states |
| Component pixels | Vitest `toMatchScreenshot` | States x light/dark x **every design** |
| Page pixels, flows, performance | Playwright on the built showcase | Every test page x design x light/dark x sizes |
| Package correctness | publint, attw, `"use client"` check, install the packed tarball in a Vite and a Bun fixture | Before each release |

**Screenshots of Cupertino must be taken on macOS.** The system font does not exist on Linux, so Linux baselines show another font. Vitest names baselines per platform (`push-webkit-darwin.png` [T]). Budget: macOS runners cost $0.062 a minute; GitHub Free includes $12 a month, about 190 minutes [V]. So:
- Visual tests run **locally on the Mac** (`pnpm shots`) and are the gate for visual changes.
- CI on Linux runs everything else.
- Baselines in Git LFS or a small curated set. Tolerance `allowedMismatchedPixelRatio: 0.01`, animations off, fixed clock.

**axe does not see everything.** It does not judge text over a translucent blurred material reliably [A]. For Cupertino, compute contrast against the worst-case backdrop in the token test.

**CSP:** serve the showcase with `style-src 'self'` so that injected styles fail a test (one consumer needs this).

---

## 8. Making it usable for coding agents

Vercel's evals (January 2026): a compressed 8 KB docs index inside `AGENTS.md` passed 100 %, skills reached at most 79 %. [V] <https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals> So: **a short index always in context, details on demand.**

| Artefact | Where | Made by |
|---|---|---|
| `AGENTS.md` in the repo root | rules, commands, where things are; one per package | hand, short |
| `AGENTS.md` per design (package root + registry item) | one line per component, tokens to use, 10 do/don't rules | generated + hand-written rules |
| Component reference `*.md` | props, states, one correct example | generated from types, JSDoc and stories |
| `skills/<design>/SKILL.md` in the package | how to build a screen in this design | hand |
| Storybook MCP / skills | while working in this repo (`npx storybook add @storybook/addon-mcp`) | Storybook |
| shadcn MCP | lists and installs registry items in a consumer | shadcn; set up in the consumer |
| `llms.txt` | only when the docs site is reachable by the agent | generated |

- pnpm 12.11+ links `skills/<name>/SKILL.md` from an approved dependency into `.claude/skills`. [V] <https://pnpm.io/agent-skills> The apps that use npm or bun get the same files through a registry item.
- JSDoc on components and props is the source for Storybook, manifest and agent docs. Write **when to use it**, not what it is.
- Kumo is a good model: generated component registry, custom lint rules against raw colours, `llms.txt`, a scaffold command, `AGENTS.md` per folder. [V] <https://github.com/cloudflare/kumo>
- One lint rule worth having from the start: no raw colours in component CSS, only tokens.

---

## 9. Repo layout

```
design/
├── AGENTS.md                     # CLAUDE.md contains only: @AGENTS.md
├── README.md
├── package.json                  # scripts: dev, build, test, shots, gen, ci:all
├── pnpm-workspace.yaml           # catalog, allowBuilds, versioning
├── tsconfig.base.json
├── registry.json                 # GENERATED root registry, includes registry/*
├── registry/                     # GENERATED and committed (copy channel)
├── packages/
│   ├── ui/                       # every component, one public API
│   │   ├── src/core/             # hooks and pure logic Base UI lacks; no DOM styling, no CSS
│   │   ├── src/<component>/{<component>.tsx,.stories.tsx,.test.tsx,index.ts}
│   │   ├── src/design/           # DesignProvider, DesignDefinition type, public token names
│   │   ├── slots.json            # GENERATED: component -> slots, variants, sizes, states
│   │   └── .storybook/           # one Storybook, design as a global
│   ├── design-cupertino/
│   │   ├── tokens/               # *.tokens.json + cupertino.resolver.json
│   │   ├── src/<component>.css   # one file per component in slots.json, checked by CI
│   │   ├── src/{index.ts,styles.css,tailwind.css}   # index.ts exports the DesignDefinition
│   │   ├── skills/cupertino/SKILL.md, AGENTS.md
│   │   └── terrazzo.config.ts
│   └── design-switchyard/        # same shape
├── apps/
│   └── showcase/                 # Vite + React, private
│       └── src/{fixtures,pages}/ # pages written once; ?design= selects the look
├── tests/pages/                  # Playwright: screenshots, flows, performance budgets
├── tools/{native-reference,fidelity}/   # macOS ground truth; scoring loop
└── docs/{research,adr}/
```

Not included on purpose: a shared `tokens` package (designs share names, not values), a separate `core` package (one component package uses it, so it is an entry of `ui`), a shared `icons` package (each design maps the icon names used inside components; app icons are `ReactNode`), Turborepo, a docs framework, a wrapper around Base UI.

**Hosting the showcase:** GitHub Pages for a private repo needs a paid plan [V]. Run it locally first; when a URL is needed, use a static host with login in front, for example Cloudflare Workers static assets behind Access [A].

---

## 10. Build order

1. **Skeleton:** workspace, tokens -> CSS, tsdown, one `Button`, `Select` and `Dialog` in `ui` with **both** designs, Storybook, tests, publint, and the design completeness check. This proves the architecture on day one.
2. **Registry proof:** push, then run `shadcn add` from the real private repo into a scratch app, and into one Bun app. This is the largest untested assumption.
3. Components in the order the pages need them, each finished in both designs before the next one. Order: `00-synthesis.md` section 5. Pages drive the components; no component without a page or a consumer that uses it.
4. `ui/core` grows with mail (selection, split view, virtual list) and dashboard (table).
5. GitHub Packages when the first private consumer appears.

---

## 11. Versions (npm, 2026-12-26) [V]

| Package | Version | Licence | | Package | Version | Licence |
|---|---|---|---|---|---|---|
| react / react-dom | 19.3.1 | MIT | | storybook | 11.1.0 | MIT |
| @base-ui/react | 1.10.0 | MIT | | vitest | 5.1.2 | MIT |
| tailwindcss | 4.3.5 | MIT | | vitest-browser-react | 2.3.0 | MIT |
| typescript | 7.1.2 | Apache-2.0 | | @playwright/test | 1.66.1 | Apache-2.0 |
| vite | 8.4.6 | MIT | | @axe-core/playwright | 4.14.1 | MPL-2.0 |
| @vitejs/plugin-react | 6.4.0 | MIT | | @terrazzo/cli, plugin-css | 2.11.0 | MIT |
| babel-plugin-react-compiler | 1.0.0 | MIT | | style-dictionary | 5.8.1 | Apache-2.0 |
| @rolldown/plugin-babel | 0.3.2 | MIT | | lightningcss | 1.33.0 | MPL-2.0 |
| tsdown | 0.23.12 | MIT | | oxlint / oxfmt | 1.99.0 / 0.84.0 | MIT |
| publint | 0.3.25 | MIT | | pnpm (latest; local 12.9.0) | 12.31.0 | MIT |
| @arethetypeswrong/core (cli: 0.18.6) | 0.18.5 | MIT | | @changesets/cli | 3.2.0 | MIT |
| shadcn | 4.24.1 | MIT | | @cloudflare/kumo | 2.22.0 | MIT |

The native React Compiler (`oxc-transform-react`) is documented as experimental; stay on the Babel preset.

---

## 12. Not verified

- `shadcn add` from a real private GitHub repo (documented; only local files tested).
- Publishing to and installing from GitHub Packages; the release workflow.
- `pnpm version -r` writing versions and changelogs (plan output only).
- The `light-dark()` emitter with wide-gamut (P3) colours and composite tokens.
- Storybook 11.1 with one config and a `design` global, run once per design.
- The one-library architecture beyond `Select` and `Dialog`: shell, sidebar, table, toolbar.
- Rendering cost of many `backdrop-filter` layers on data-heavy Cupertino pages. Measure early on the dashboard.
