# Faster CSS: classes in what is built

Not done yet. Measured on 27 December 2026 on `/kit`: 17,000 elements, the CSS of all six designs loaded, time to give the
whole page its style again.

|                      | `[data-slot='x']`, as now | `.ui-x` |
| -------------------- | ------------------------- | ------- |
| WebKit, Cupertino    | 5.6 s                     | 0.9 s   |
| WebKit, Rulingpen    | 2.5 s                     | 0.5 s   |
| Chromium, Cupertino  | 1.8 s                     | 1.0 s   |

**Why.** Browsers find rules by the class at the end of a selector, but for an attribute only by its name. Every element with
a `data-slot` is held against every rule about any slot. An app has one design, so it pays about a sixth of these times.

**Idea.** `[data-slot='x']` stays in the source and stays public. The build writes `.ui-x` instead, which has the same weight
(`tools/design-build/src/fence.ts` already rewrites selectors), and each part of a component has that class too.

**To solve first.**

- Every part needs the class next to its `data-slot`, also in code that `shadcn add` copies, and an app may add classes.
- With `render={<Button />}` the last `data-slot` wins, but classes are added up. A test has to prove that each element has
  exactly the class of its slot.
- `structure.css` as well. An app that uses `[data-slot]` in its own CSS must notice nothing.

Decide with the page that has a table of 500 rows, in WebKit, with one design.
