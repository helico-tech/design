# Fidelity

`pnpm fidelity` draws our controls in WebKit at 2x, with the exact native colours (`cupertinoFaithful`), and compares
each one with the capture of a real AppKit control in `tools/native-reference/output/legacy-sdk15`.

The captures show Apple UI, so they are not in git. Without them the command says so and stops with exit code 2. It is
therefore not part of `pnpm run ci`. The tests of the score and the ratchet are.

| Command                         | What                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------- |
| `pnpm fidelity`                 | All cases. Fails if a score is lower than in `baseline.json`. Sheets go to `.shots/`.   |
| `pnpm fidelity popup search`    | Only the cases with one of these parts in their id. Sheets go to `tools/fidelity/out/`. |
| `pnpm fidelity --update`        | Also records better scores. It never records a lower one.                               |
| `pnpm fidelity --base <commit>` | Compares with the file of that commit, so that an edit of the file cannot hide a drop.  |

## One round

1. Run it, and look at the sheet of the worst control: native, ours, and the difference times eight.
2. Change a token or the CSS in `packages/design-cupertino`. Run it with a filter.
3. Keep the change if the score is better and you can say why a Mac does it. Do not bend the CSS to one word or to a
   capture with a flaw.
4. `pnpm fidelity --update`.

## The score

100 is equal. Five errors count together, and the worst counts most: `box` (size, in device pixels), `radius`, `fill`
(colour of the areas), `detail` (colour of each pixel) and `edge` (distance between the outlines). Small differences that
nobody can see are free. The numbers are in `src/score.ts`.

Some captures show more than one shape. `face` in a case says where the box of a checkbox or the chosen segment is, so that
`box` and `radius` do not measure its words. `origin` says where the control starts, for loose text and for controls with
the colours of two faces, such as a switch: there the place cannot be found from the picture.

Icons are drawings of our own, so they are left out (green in the sheet). A `flaw` in `page/cases.tsx` says what is
wrong with a capture. Its score stays low and counts apart. What is not compared at all is in `src/skip.ts` with a
reason. When `ui` gets a component that a reason waits for, the command says that its cases are still to do.
