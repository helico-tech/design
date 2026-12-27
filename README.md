# Design

One set of React components that can wear different designs. An app is written once. Which design it wears is one import.

| Package                          | What it is                                                                                      |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@helico-tech/ui`                | All components: what they do, their props, keyboard and screen reader support. No looks.        |
| `@helico-tech/design-cupertino`  | Looks like an app on macOS 15.                                                                  |
| `@helico-tech/design-switchyard` | A warm, dense web console, inspired by Cloudflare's design system, with an identity of its own. |
| `@helico-tech/design-lampblack`  | Calm and dense, for work with the keyboard, with an identity of its own.                        |
| `@helico-tech/design-pebblework` | Friendly, round and roomy, and compact for busy screens, with an identity of its own.           |
| `@helico-tech/design-rulingpen`  | A drawing sheet: one blue ink, line weights and hatch, and a red pencil for what is wrong.      |
| `@helico-tech/design-cellwork`   | A terminal: one size of letters, lines and brackets on a grid of characters. Nothing moves.     |

The packages are not published yet. For now they are used inside this repo only.

## Look at it

You need Node 24 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

Then open the address that it prints.

- **Pages**: an example app of an invented ferry company.
- **Kit**: every component with all its variants and states.
- **Compare**: one page in all designs, side by side.

The switches at the top change design, light or dark, density and reading direction. They are also in the address, so a
link shows exactly what you see.

## Use it in an app

```tsx
import { cupertino } from '@helico-tech/design-cupertino';
import { AppShell, Button, DesignProvider } from '@helico-tech/ui';
import '@helico-tech/ui/structure.css';
import '@helico-tech/design-cupertino/styles.css';

export function App() {
  return (
    <DesignProvider design={cupertino} root>
      <AppShell product={{ name: 'Veldhaven Ferries' }} title="Departures">
        <Button variant="primary">Add crossing</Button>
      </AppShell>
    </DesignProvider>
  );
}
```

For another design, change the two imports that name it and the `design` prop. Nothing else changes.

Good to know:

- Light and dark follow the computer. Use `scheme="dark"` to force one.
- A `DesignProvider` inside another one can change the scheme, the accent colour or even the design of a part of a page.
- Put fields that are sent together in a `Form`. It stops a submit with mistakes, shows them and moves to the first one.
- Something that goes to another address is a `ButtonLink` and not a `Button`, so that people can open it in a new tab.
- An app that uses few components can load `css/design-root.css`, `tokens.css` and `css/<component>.css` of a design instead
  of `styles.css`.
- Fonts per design. The app loads them, for example with `@fontsource-variable/inter`. Take the variable fonts where they
  exist: Lampblack has weights in between.

  | Design     | Fonts                                                       |
  | ---------- | ----------------------------------------------------------- |
  | Cupertino  | That of the computer, and Inter where there is no Mac font  |
  | Switchyard | Inter, Geist Mono                                           |
  | Lampblack  | Inter, JetBrains Mono                                       |
  | Pebblework | Figtree, JetBrains Mono                                     |
  | Rulingpen  | IBM Plex Sans, IBM Plex Mono (400, 500, 600), National Park |
  | Cellwork   | JetBrains Mono                                              |

- What is heavy has an entry of its own, so that an app without it does not load it: `@helico-tech/ui/table` (`DataTable`),
  `/list` (`List`), `/tree` (`Tree`, `SortableList`), `/split-view`, `/board` (`PanelGrid`) and `/chart` (all charts with axes). Everything
  else is in `@helico-tech/ui`.
- An app without Tailwind sets `body { margin: 0 }` itself.
- It works under a strict content security policy (`style-src 'self'`).
- With Tailwind 4 you can also import `@helico-tech/ui/tailwind.css`. Then classes such as `bg-background` use the
  colours of the design.

## Copy the files into an app

An app can also get the source files, for example to change them. Each design has one item per component:

```sh
pnpm registry
cd ../my-app
npx shadcn add ../design/tools/registry/dist/r/switchyard-dialog.json
```

- The files land in `src/components/helico`, apart from the components of the app. An item has everything that it needs.
- If the app has a `components.json`, the CSS imports are added too. Otherwise the command prints them.
- TypeScript 5 needs `"DOM.Iterable"` in `lib`. TypeScript 7 does not.
- `registry.json` in the same folder is for GitHub: once that folder is the root of a branch or repo,
  `npx shadcn add <owner>/<repo>/switchyard-dialog#<branch>` works for everybody who can read it.

## Work on it

| Command                       | What it does                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm run ci`                 | Everything below. Run it before you push.                                                                |
| `pnpm check`                  | Finds gaps: a component without a look in one of the designs, colours outside the tokens, weak contrast  |
| `pnpm lint`, `pnpm typecheck` | Code style and types. `pnpm fmt` repairs the format.                                                     |
| `pnpm build`                  | Builds the packages and the showcase                                                                     |
| `pnpm test`                   | Tests of the components in Chromium, a few in Firefox, and on GitHub all in WebKit, the engine of Safari |
| `pnpm webkit`                 | The same in WebKit, in Docker, because WebKit can stop the window system of a Mac                        |
| `pnpm e2e`                    | Tests of the built showcase. Run `pnpm build` first.                                                     |
| `pnpm gen:component <name>`   | Creates all files for a new component, in an entry of the package if you add its name                    |
| `pnpm registry`               | Writes the files to copy into apps, in `tools/registry/dist`                                             |
| `pnpm shots`                  | Saves pictures of all pages and components in `.shots/`. Run `pnpm build` first.                         |

The tests need their browsers once: `pnpm --filter @helico-tech/tests exec playwright install chromium webkit firefox`.

How to add a component, a design or a page is in [AGENTS.md](AGENTS.md). It is written for coding agents and is just as
useful for people. Why it is built this way is in [docs/adr](docs/adr). The research behind it is in
[docs/research](docs/research).

This is a private project. Licences of the work of others are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
