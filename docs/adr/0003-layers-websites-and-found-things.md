# 3. Layers, websites and found things

Date: 2026-12-27. Status: accepted.

## Context

This round adds popups, the frame of a website, text from a CMS, and lists that people search. Four things did not fit the
contract of ADR 1 and 2:

- Eight components float above the page. Each design drew the same surface, edge and shadow again for each of them.
- HTML from Markdown has no `data-slot`, and the contract knows only slots.
- `AppShell` places its parts with options (`ShellLayout`). A website needs character too.
- The keys of a Mac and of Windows are not the same, and a server does not know which one people have.

## Decision

**The ground of a layer is an attribute.** An element that floats has `data-layer` with one of six roles, from `layerProps()`.
A design draws the roles in `layer.css`, in `:where()`, so that a rule on a slot always wins. A new popup then looks right
before it has any CSS. An own component `Layer` around each popup was no good: Base UI owns that element and its states.

**Two new keys in a spec.** `everywhere` names an axis that stands on elements of other components, as `data-layer` does.
`elements` names HTML without slots. `pnpm check` asks for a rule for each value and each element, as it does for slots. A
design that is made from the contract alone (`tests/fixtures/third-design.ts`) can do both.

**Elements are styled only in `Prose`**, with one selector that skips everything that has a slot or stands in a component. So
the rule "styles go on slots" stays for all others, and a `Card` in a story looks as it does in an app.

**`SiteShell` has no options.** ADR 2 needed them, because a part of `AppShell` can stand in another bar, and then its size, its
words and its place in the DOM change. In a website the parts always stand in the same order: header, headings, text, footer.
What differs is a grid, lines and room, and that is CSS. The same is true for the place of toasts and the arrow of a popover.
When a design needs a part of the site in another order for the keyboard too, this has to be thought through again.

**`DesignProvider` has `platform`**, `apple` or `other`. An app with a server reads it from the request. Without it the browser
decides, and until then the place of the keys is empty and not wrong.

**On a phone every drawer is a sheet at the bottom.** That is behaviour, so all designs do it.

**Long lists are not virtual.** 100 rows are drawn, and more when people come near the end.

## Consequences

- A new component that floats uses `layerProps()`, and has no surface or shadow in its own CSS files.
- Whoever changes `layer.css` changes eight components. The kit page `layer` shows them side by side.
- `:where()` in `layer.css` must stay. Without it the order of the files decides who wins.
- An app must clean the HTML that it gives to `Prose`.
- A list with more than a few thousand rows that people scroll through from start to end is slow at the end. That is a table, and
  `DataTable` will have rows that come and go.
- Without scripts the links of a website are not reachable on a phone. The main ones belong in its footer too.
