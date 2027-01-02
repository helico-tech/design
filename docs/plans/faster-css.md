# Faster CSS: classes in what is built

Not now, see the end. Measured on 27 December 2026 on `/kit`: 17,000 elements, the CSS of all six designs loaded, time to give the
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

## Decision of 27 December 2026: not now

The page Fleet with 504 rows and 13,000 elements, with the CSS of one design, as in an app. Time to give the whole page its
style again, lowest and highest of four designs:

|          | `[data-slot='x']`, as now | `.ui-x`       |
| -------- | ------------------------- | ------------- |
| WebKit   | 0.44 to 0.51 s            | 0.12 to 0.14 s |
| Chromium | 0.44 to 0.52 s            | 0.30 to 0.33 s |

Half a second for a table that no app should draw as a whole is not worth a second name for each part of a component. The
slow cases were pages with the CSS of six designs. The showcase loads one design now, and so do the tests (`wearOnly` in
`tests/support/designs.ts`). Look again when `DataTable`, which draws only the rows on the screen, feels slow.

## Measured again on 2 January 2027

A table of 500 rows with 10,000 elements, Cellwork, time to draw it once. Each round of 20 components adds about 13% more rules,
and so about 15% more time in both browsers: WebKit holds every element with a slot against all 1,800 rules that end in only a
slot. No rule stood out. What the build writes did cost more than it had to, and `fence.ts` now says why at its top.

|          | Before the round | After it | With plain rules in one fence | With `.ui-x` too |
| -------- | ---------------- | -------- | ----------------------------- | ---------------- |
| WebKit   | 765 ms           | 918 ms   | 753 ms                        | 140 ms           |
| Chromium | 776 ms           | 900 ms   | 488 ms                        | 160 ms           |

In WebKit that pays for one round. The next ones add their 15% again, and only a class or another name for each part ends
that. So decide on this before the rounds after the next one, and not when a page feels slow.
