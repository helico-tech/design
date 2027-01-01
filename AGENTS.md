# Working in this repo

One component library (`packages/ui`) whose components work unchanged in every design (`packages/design-*`). The owner's
decisions in `docs/research/000-owner-decisions.md` are binding. The contract is explained in
`docs/adr/0001-one-library-many-designs.md`, the frame of an app in `docs/adr/0002-the-frame-of-an-app-in-six-designs.md`,
layers, websites and text from a CMS in `docs/adr/0003-layers-websites-and-found-things.md`.

## Rules

1. `ui` decides what a component does. A design decides how it looks. No colour, font, border or shadow in `ui`, no
   `if (design === ...)` anywhere.
2. A component is done when it is complete in **every** design, has a kit page and has tests. `pnpm check` and
   `pnpm test` say so, not you.
3. A design may differ by, in this order: a token, CSS on slots, an icon, an option in `DesignOptions`. Never by a prop
   or by behaviour.
4. Raw colours only in `tokens/*.tokens.json`.
5. A page has no CSS, no `className`, no `style` and no name of a design. If it needs one, a component is missing something.
6. No fonts, symbols or images of Apple, no names or logos of the companies that inspired a design, in `packages` or
   `apps`. No Liquid Glass.
7. Packages are newer than you remember. Read the types and docs in `node_modules` before you use an API. Base UI has
   its docs in `packages/ui/node_modules/@base-ui/react/docs`.
8. Never edit `*.gen.css` or `slots.json`. Run `pnpm gen`.
9. Never weaken or skip a check or test to make it pass.

Finish with `pnpm run ci`.

## Where things are

| Path                                  | What                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `packages/ui/src/<name>/`             | One component: `<name>.tsx`, `<name>.spec.ts` (its styling contract), `index.ts`                  |
| `packages/ui/src/design/`             | `DesignProvider`, the public tokens, `DesignOptions`, the layout of the app frame                 |
| `packages/ui/src/structure.css`       | Layout that is the same in every design: what scrolls, fills and floats                           |
| `packages/design-<id>/tokens/`        | Colours, sizes and times as DTCG JSON                                                             |
| `packages/design-<id>/src/<name>.css` | How one component looks in this design                                                            |
| `apps/showcase/src/pages/`            | App pages. `pages/kit/<name>.tsx` shows one component.                                            |
| `tools/design-build/src/`             | `gen`, `check`, the CSS bundler and the component generator                                       |
| `tools/registry/src/`                 | Makes the items for `shadcn add` from the source. A new component or design needs no change here. |
| `tests/`                              | `components` (Vitest in real browsers), `tools` (Node), `e2e` (Playwright on the built showcase)  |

## Add a component

1. `pnpm gen:component progress-bar`. It creates every file, and `pnpm check` now fails in each design. That is on purpose.
   `pnpm gen:component data-table table` puts it in the entry `./table`: for something heavy that not every app needs.
2. Write the component on Base UI if it has the behaviour. Look at `button`, `field` and `select` first, and copy how
   they do it:
   - Every element that a design may style has a `data-slot`. Variants are `data-*` attributes with a value, states are
     empty ones (`data-loading=""`).
   - Pass `...props` and `ref` on. Say in the props what a person must know and TypeScript cannot say.
   - What floats spreads `layerProps()`. Its surface, edge, shadow and motion are in `layer.css` of a design, once for all.
   - Popups go in the portal of `useDesign()`. Words come from `strings`. Sizes come from `useControlSize`.
   - Something in a list that can be late or cancelled takes `StatusProps` from `core/status.ts`.
   - A part of a bar that gives up something when there is no room uses `useRoom`.
   - Keys are written as `Mod+P` and drawn by `KeyCaps`.
   - A part that scrolls uses `ScrollPart` or `useScrollTabStop`, or the keyboard cannot scroll a long text in it. One that
     scrolls sideways also uses `useOverflowMarks`, and each design says at that end that there is more.
   - A component with a title renders its header or title first in the DOM, in a slot of its own. A design may put it
     elsewhere with CSS (`title-first.test.tsx`).
   - A text-like field draws `FieldFrame`. It has the edge, the ground, the focus ring and the sizes.
   - The content of a popup goes in `LayerBoundary`, or it inherits settings of the bar or field it opens from.
   - A container that handles events ignores those from outside its own element: React events pass through portals.
   - A part that a button in it can take away uses `useFocusAfterRemoval`, or the keyboard starts again at the top.
   - A control that keeps its value in React uses `useFormValue` with `useFormReset`.
   - Rows that people go through with the keys use `useLineFocus`, and hundreds of them also `useVirtualLines`. Their rows come
     and go in parts without a `data-slot`. Choosing is `useChoice`, dragging `useDragLines` with a `DragHandle`, a line that
     changes a size `Divider`.
   - Buttons that come in the place of a number show for `:hover`, `[data-look]` and `:has(:focus-visible)`, not for
     `:focus-within`: a click would leave them there. The number gets `pointer-events: none`, or it lies on top of them.
   - The icon `overflow` is for what had no room, `more` for a menu that is always there.
   - React does not repair `style` attributes that a content policy blocked in HTML of a server. Add the component to
     `server.test.tsx`.
3. List slots, axes and states in `<name>.spec.ts`. The first value of an axis is the default. Every other `data-*` goes in
   `attributes`, and also in `optional` when a design may ignore it. Run `pnpm gen`.
4. Layout that must be the same everywhere goes in `structure.css`. Everything else goes in each design.
5. Give it a look in every design (next section) until `pnpm check` passes.
6. Show every slot, variant and state in `pages/kit/<name>.tsx`. Something that opens is a `Scene`, a frame of its own.
   A test fails for whatever is missing.
7. Test what it does, in `tests/components/<name>.test.tsx`: pointer, keyboard, focus, controlled and uncontrolled,
   forms, right to left. Tests run in every design and in the bare design `plain`.
8. Look at it: `pnpm dev`, then `/compare?page=kit/progress-bar`, light and dark.

### CSS of a component in a design

```css
@layer components {
  @scope ([data-design='switchyard']) to (:scope [data-design]) {
    [data-slot='button'] {
      background: var(--ui-color-surface);
      transition: background var(--ui-duration-fast) var(--ui-ease-standard);

      &:is(:hover, [data-look='hover']) {
        background: var(--sy-control-hover);
      }
    }
  }
}
```

- `@scope` keeps designs apart when one is inside the other. Leave it out and `pnpm check` fails. The build writes it as
  selectors, because WebKit is slow with it (`fence.ts`): `:scope` can only stand in front, as in `:scope[data-narrow] ...`.
  A plain rule is never about the element of the design itself.
- `[data-look]` forces hover, active and focus in the kit. Always write it next to the real state.
- Public tokens are `--ui-*` and mean the same in every design. Private ones have the prefix of the design (`--cup-*`,
  `--sy-*`) and are made in its token files. `--_name` is for one component only, but it goes on to everything inside. A
  table with a `--_edge` of its own says `--_edge: initial` on its root, or it takes the one of a card around it.
- Every transition uses `var(--ui-duration-*)`, which is 0 for people who asked for less movement.
- No `!important`, `url()`, `@font-face` or browser prefixes that the browsers in the tests do not need.
- If a slot or state needs nothing in this design, say why: `/* @unstyled hover: a Mac shows only another pointer */`.
  A variant cannot be left out. `@unstyled slider-mark hover: reason` is about a state of one slot.
- A thin mark, such as a bar of a chart, can be 2 px wide. Take the space around it from a part of its width, never from a
  border, or nothing is left.
- The rows of a `DataTable` with a `rowHeight` have exactly that height: no `padding-block` in the cells. The list of the
  rows in sight counts with it.
- Never `:has()` without a slot in front of it, as in `:is(:has(...))`: the browser then asks every element of the page.
- Before a `+` or `~` stands something with a slot, never only `*`, `:not(...)` or the name of an element. Or the browser looks
  at all cells of a table again for each row that comes. And no `:has()` in front of a `+` or `~` in what can be there
  hundreds of times: one arrow key then costs a look at the whole list.
- Never `::placeholder`, because Firefox does not paint it in `@scope`. For another colour, set
  `--ui-color-text-placeholder` on the input.
- `text-wrap-style`, never `text-wrap`: that also ends the `nowrap` of a text that is cut off.
- A finger and more contrast win from density. A size for touch is at least the one of `relaxed`, or `pnpm gen` fails.
- Check forced colours (`@media (forced-colors: active)`) for anything that shows a state by its background alone.
- The value of a meter, progress bar, slider, switch or bar in a chart is an element of its own. In forced colours it gets
  a border, or `forced-color-adjust: none` with `CanvasText` or `Highlight`, or it is gone. Test it with pixels in Chromium: WebKit
  reports forced colours but does not paint them.
- On a selected row a design gives the public text, status and border tokens new values, and components read only public
  tokens there. Then an icon, badge or chart in the row is right too. If the normal colours stay, prove them in
  `tokens/contrast.json`.

## Add a design

It is a new folder, `packages/design-<id>`. If you have to change `ui`, the contract has a gap: keep the change general,
and write it down in an ADR.

1. Copy `package.json` and `tsdown.config.ts` of an existing design, change the names, run `pnpm install`.
2. `tokens/<id>.resolver.json` with the token files. `pnpm gen` lists each public token that is missing. Every token has a
   light and a dark value. Private tokens have one short prefix.
3. `src/index.ts` exports `export const <id> = defineDesign({...})`. TypeScript asks for every option, and `defineDesign`
   checks that each part of the app frame has one place on the screen. Only `brand`, `breadcrumbs` and `history` may be in
   `omit`. `closed: null` puts the parts of a closed sidebar beside the title. `breadcrumbs: 'parents'` is for a path right
   next to the title.
4. One CSS file per component and `src/styles.css` that imports them. `pnpm check <id>` lists what is missing.
5. Pairs of private colours that lie on each other go in `tokens/contrast.json`, so that their contrast is checked too.

Showcase, tests and checks find the folder by themselves. Only a font that no other design uses needs a hand: the package of
Fontsource in `apps/showcase` (`package.json` and `src/fonts.css`), a row in `THIRD_PARTY_NOTICES.md` and a line in `README.md`.

## Add a page

1. Write `apps/showcase/src/pages/<name>.tsx` with components of `ui` only, and invented data in `src/data`. Layout is
   `AppShell`, `Stack` and `FormSection`. Other views of the page go in `views`, filter and order in `viewActions`. Always
   give the whole path in `breadcrumbs`: the design decides how much of it shows.
   A chart that fills a `Panel` and has `legend="none"` puts its table button in the title of that panel by itself.
2. Add it to `pages/registry.ts`. The tests then open it in every design, light and dark, on a phone and mirrored.
3. State that a link must keep, such as the open row, goes in the address with `useQueryState`.
4. Add a test of one real task to `tests/e2e`.

## Tests

- Whole suites, `pnpm e2e` and `pnpm webkit` wait for each other on this Mac, also between worktrees, and use 4 workers
  (`tools/one-at-a-time.sh`). Never go around it: other work runs here too. Run them in the background and wait.
- `pnpm test components/button` runs one file. `pnpm test --project tools` runs only the Node tests.
- `renderIn` switches on the CSS of only the designs in the page, as an app has it. A test that brings in another design later calls
  `wearAll()` first.
- A console warning fails a test. `takeConsoleMessages()` is for a test that causes one on purpose.
- Run the whole `pnpm run ci` before a push, and WebKit in Docker as below: GitHub repeats only the component tests and the real pages in WebKit,
  not the page of each component. A run there costs the owner minutes, so push a finished round, not every commit.
- WebKit runs in Docker and on GitHub, not on a Mac: it leaves graphics memory behind until the window system stops and the
  owner is logged out (`tests/support/browsers.ts`). `pnpm webkit` runs all component tests in WebKit in about 7 minutes, and
  `pnpm webkit 'pnpm test --project "components (webkit)" components/select'` one file. It needs Docker with 9 GB of memory.
  Run it before a push, and then the pages: `pnpm webkit 'pnpm build && pnpm e2e --project=webkit'`. Never record or film a
  page in WebKit.
- WebKit skips buttons with Tab, as Safari does. Use `pressTab()` from `tests/support/render.tsx`.
- `components/pixels.test.tsx` looks at what a browser paints, and is the only file that also runs in Firefox. Use it for
  a defect that `getComputedStyle` does not show.
- `pnpm e2e` tests `dist`. Run `pnpm build` first, or you test yesterday's code.
- A new rule in `check` needs a test that breaks it: `tests/tools/check-designs.test.ts` or `check-source.test.ts`.
- `tests/fixtures/third-design.ts` makes a design from the contract alone. If a change breaks it, the change also breaks
  the next real design.
- Pictures for the owner go in `.shots/` (`pnpm shots`), which git ignores. Each shows one window of at most 1680 × 1100, never a whole
  long page.

## Other

- `pnpm fidelity` compares Cupertino with captures of real Mac controls, and fails when a score drops. Run it after a
  change of its CSS or tokens. The captures are only on the Mac of the owner. See `tools/fidelity/README.md`.
- `tools/native-reference` measures real Mac controls. Never run its `run.sh` without the argument `legacy`: the default
  captures the look that the owner does not want.
- Commit and push only when the owner asks. Nothing is published yet.
