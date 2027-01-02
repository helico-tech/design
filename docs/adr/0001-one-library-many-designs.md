# 1. One component library, many designs

Date: 2026-12-26. Status: accepted.

## Context

The owner wants a large set of components that work in several designs: Cupertino (macOS 15), Switchyard (a web console)
and later more. An app must be able to change its design without changing its code. A third design must fit without a change
in the component package. These designs differ in more than colour: a Mac has its title in a toolbar with icons, and a web
console has a page header with text buttons.

## Decision

**One package has all behaviour, and one package per design has all looks.** `@helico-tech/ui` renders the elements, with
Base UI for the behaviour. Each element has a `data-slot`, variants and states are `data-*` attributes. A design is:

- **Tokens.** A closed list of public names (`--ui-*`), with the same meaning in every design. The build fails when one is
  missing or unknown.
- **CSS on slots**, one file per component.
- **Icons** for the few glyphs that components draw themselves.
- **Options**, a closed typed list for what CSS cannot do: whether a list opens over its button, or in which bar the
  title stands.

**The contract is data.** Next to each component a `*.spec.ts` lists its slots, variants and states. `pnpm gen` collects
them in `slots.json`, and `pnpm check` compares every design with it. So "complete in every design" is a check, not a
promise. Other `data-*` attributes that a design may use are in `attributes`. A design must have a rule for each of them,
unless the spec calls it `optional`, as the regions of the app frame are.

**Text is not enough, so the kit is measured too.** A rule can exist and do nothing. The tests on the built kit pages
compare how each variant, state and focus is drawn with the default one, and fail when people cannot see a difference.

**A layer starts afresh.** React contexts pass through portals, so a dialog inside a small, disabled field would be small
and disabled as well. `LayerBoundary` (`core/boundaries.tsx`) stops them at each popup, and `DesignBoundary` at a provider
with another design. React events pass through portals as well: a container that handles them ignores an event whose
target is not inside its own element.

**Looks follow the nearest scope.** `DesignProvider` writes its settings as attributes on one element. The CSS of a design
is in `@scope ([data-design='x']) to (:scope [data-design])`, so designs can be inside each other. Popups are mounted in
an element with a copy of the attributes. Light and dark are one value, `light-dark()`, so everything follows
the single property `color-scheme`.

The build writes `@scope` as selectors (`tools/design-build/src/fence.ts`). Browsers look for a scope before they look at
the slot, for each rule and each element, and in WebKit a list of 200 options then took over a second to open. A test
compares the selectors with the browser's own `@scope`. Rules in a rule become rules of their own, and all rules of a design
stand in one fence: both cost time for each element of a page, also of a page without that component.

**Order is decided by cascade layers**, `theme, base, components, utilities`: tokens, structure of `ui`, the design, the
app. This is also the order of Tailwind 4, so an app can use both.

## Alternatives

- **One component package per design.** Freedom for each design, but every component is built, tested and repaired as many
  times as there are designs, and their props drift apart.
- **Tailwind classes in the components, as in shadcn/ui.** The look is then inside the component, and a second design needs
  a second copy or a very long list of variants.
- **CSS in JavaScript.** Needs an exception in a strict content security policy, and work while the page runs.
- **Only tokens, no CSS per design.** Enough for another colour and radius, not for a Mac next to a web console.

## Consequences

- Each new component costs one CSS file per design. The generator creates it and the check insists on it.
- A selector on `data-slot` is public API. A renamed slot breaks designs, so the generated file `slots.json` is in git and
  shows it in a review.
- `light-dark()` and nesting need browsers from about 2024. `light-dark()` cannot be rewritten for older ones, so the CSS is
  bundled without browser targets.
- Two designs in one page load both stylesheets, 18 to 30 kB each after compression. The build stops at the budget in `budget.ts`. An app that
  uses few components can load `@helico-tech/design-<id>/css/<component>.css` for each of them instead.
- `DesignOptions` can grow into a place for special cases. An option needs proof that tokens and CSS cannot do it.
- A design cannot add a prop. An idea that needs one becomes a feature of the component, in all designs.

## Proof so far

- Two very different designs pass the same tests, and also with one inside the other.
- The tests have a third design, `tests/support/plain-design.ts`, with only what the contract asks and another order of the
  app frame. All behaviour works in it.
- A copy of Switchyard under a new name, in a new folder, passed all checks and tests with no change anywhere else.
- It is not yet proven by a real third design. The one inspired by Linear is the test. Each change in `ui` that it needs is
  a gap in this contract and belongs in a new ADR.
