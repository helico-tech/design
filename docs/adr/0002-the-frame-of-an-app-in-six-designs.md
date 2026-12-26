# 2. The frame of an app in six designs

Date: 2026-12-26. Status: accepted.

## Context

Four more designs are written down. Their drawings ask for things that the frame of ADR 1 cannot do. The list with proof is
in `docs/research/contract-changes.md`, changes A3 to A8. Six designs pay for every later change, so these come before the
third one is built. On a phone the path above a page was also cut to one letter for each level.

## Decision

**A part of the frame never disappears (A3, A4).** `checkShellLayout(layout, situation)` knows three situations: `regular`,
`narrow` and `closed`. It refuses a region that is not drawn in that situation. Only `brand`, `breadcrumbs` and `history` may
be in `omit`, in the types and when the design is loaded. `closed` is the layout for a wide screen without a visible sidebar.
`null` moves the parts of the sidebar beside the title, and makes a bar for them when there is none. A design that keeps a
strip of icons needs `closed` only for pages without a sidebar.

**Two new parts (A4).** `views` are other views of the same page, `viewActions` are filter, order and the like. They do not
scroll away with the content.

**`primaryLabel` (A5).** The third way to show a toolbar: the main action in words, all others as icons. `primary` now also
arrives at an icon button. Cupertino draws it as bare as the others.

**The page has its name once (A6).** With `breadcrumbs: 'parents'` the path stops before the page, and the `h1` gets
`aria-current="page"`. The app always gives the whole path. `Breadcrumbs` itself has `endsWithCurrent`.

**A status has two props, the same everywhere (A7).** `StatusProps` in `core/status.ts`: `tone` is only a colour, `struck` is
the reason in words. `SidebarItem` has them now, other lists follow. The struck name stays readable.

**Two hooks (A8).** The slot `app-shell-brand-name`, and `data-narrow` on a drawer and its backdrop.

**A path without room is one way back.** When the whole path does not fit, every design shows only the nearest level above
that is a link, with an arrow before it. The page is named by its title, and screen readers still get its name in the path.
If the focus was on a level that goes away, it moves to the way back. If no level is a link, the name of the page stays.

**One order for giving way.** The members of a row (path, toolbars) are measured together by `core/room.ts`. First all get
everything back, then they give way in a fixed order, so the result depends on the width and not on how the window got there:

1. The search field, down to its smallest width (100 px, or more if the design says so).
2. The path and the actions of the page.
3. The view options.
4. The views.
5. The title, which is cut last. The line below it can be cut earlier: it is not the name of the page.

**The open view stays in sight.** In `views` the pressed button goes into the menu after all others. Without that, nothing
outside the menu says which view is open.

**The focus goes along.** When the button with the focus moves into the menu, the menu button gets the focus. When the menu
goes away because everything fits again, the first action that comes back gets it, or the pressed one. Nobody falls back to
the start of the page.

**On a phone the parts of a missing sidebar get a row of their own.** A page without a sidebar has no drawer, so its account
or search stands in the page. Beside the title it took the room of the title, down to 0 px.

## Differences from the list

- `ToolbarDisplay` stands in `design/shell-layout.ts` and the toolbar reads it from there. There was a second, equal type.
- `checkShellLayout` always needs the situation. A default would hide the mistake that it looks for.
- In the name of a struck item a real space stands between name and reason. Without it, browsers put them together in
  different ways.
- In a strip of icons the badge stays for screen readers, and the tooltip shows name, reason and badge. The list only asks
  for the reason, but a delay is as important.
- Cupertino has `views` in a second row and not in the middle of its toolbar. In a window of 860 px the middle cut the
  title to "17:40 Sund...". The row is only there when a page has views.
- `danger-text` of Cupertino in light mode went from `#b80012` to `#b40012`. On a selected row of the sidebar it had less
  contrast than 4.5:1. Both designs now have these pairs in `contrast.json`.

## Alternatives

- **A menu with all levels above, instead of one way back.** It costs a second tap and hides the names. One readable link
  works the same for pointer, keyboard and screen reader, and most people want one level up. A level further away takes more
  steps.
- **Each design chooses what a short path does.** That is behaviour, and a design does not decide it.
- **Container queries instead of measuring.** They need a width in pixels for every text and language.
- **`struck` as a yes or no.** Most screen readers do not read a line through text, so the reason would be lost.

## Consequences

- `closed` and `breadcrumbs` are required in `DesignOptions`, so a design must think about them.
- Every design needs a look for `primaryLabel`, `breadcrumbs-back`, and the tones and the struck state of a sidebar item.
- `center` keeps a row in balance, so a long title at the start of such a row is cut at half of the free room. No built
  design has a title at the start of such a row. The first one that wants to must look at this again. At the start of a row
  without a `center` a title is fine: Lampblack and Cupertino do it on a phone.
- On a phone Cupertino leaves out the arrows of the history, as Lampblack does. The browser has its own, and with them the
  title had 77 px.
- `Tooltip` draws one `tooltip-key` for each key. The type `Shortcut` of change C1 still has to come.
- `Tabs` does not exist yet. Until then a page puts a `Toolbar` in `views`.

## Lampblack, the first design on this contract

It came as a package only (decision 6). It is the first real use of `closed`, `breadcrumbs: 'parents'`, `primaryLabel` in the
frame, and of a title in the middle. Two things came out:

- **A gap in `structure.css`, now closed.** Beside a middle, a side has a fixed share of the row. The actions did not shrink, so
  they believed that the whole side was theirs, although the switch of the inspector stands there too, and they lay over the
  title. In a row with a `center` the actions now shrink and move into their menu. Rows without a middle did not change. The
  frame of Cupertino and of Switchyard gives the same pixels as before, at seven widths.
- **A path in the row of the title can be left with room for one or two letters.** CSS cannot see that: a first try with 72 px
  measured the name and not the room, so a short name such as "Fleet" became dots beside 458 px of free room. `ui` now says it:
  `data-cut` is on a path whose way back does not fit. Lampblack then shows three dots as the link, if less than 72 px of the name would be left. Its name stays the same for
  screen readers. A design that does nothing with it gets the usual three dots at the end of the name.

On a phone it has two bars (104 px) and not three: menu button, title and actions, then views and search.

**Sizes and greys that are the same as in the research.** No measured colour is a token, apart from white. Five sizes are equal
to measured ones: bars 44, controls 28, navigation row 28, list row 44, gap of the panel 8. Nine greys lie within one step of 255
of a measured grey, because both are almost neutral. Whether that is far enough away is for the owner to say. Different are
the accent, the width of the sidebar and the radius of panel and rows.

The tests of the frame now also look at the buttons and links in a row, and not only at the parts, and at 760, 730 and 700 px.
