export const componentStates = [
  'active',
  'checked',
  'complete',
  'disabled',
  'dragging',
  'empty',
  'focus',
  'highlighted',
  'hover',
  'indeterminate',
  'invalid',
  'loading',
  'open',
  'pressed',
  'readonly',
  'selected',
  'struck',
  'target',
] as const;
export type ComponentState = (typeof componentStates)[number];

/**
 * The styling contract of one component, written next to its code. `pnpm gen` collects these into `slots.json`,
 * and `pnpm check` fails when a design does not style a slot, an axis value or a state.
 *
 * A spec file ends with `as const` and not with `satisfies ComponentSpec`: `isolatedDeclarations` does not allow that on an
 * export. `pnpm gen` checks the shape.
 */
export interface ComponentSpec {
  /** Folder name, CSS file name in every design, and kit file name. */
  readonly name: string;
  /** Every `data-slot` value that the component puts in the DOM. */
  readonly slots: readonly string[];
  /** `data-*` attributes with a closed list of values. The first value is the default. */
  readonly axes: Readonly<Record<string, readonly string[]>>;
  readonly states: readonly ComponentState[];
  /**
   * Every other `data-*` attribute that the component writes: `[]` for one without a value, the values otherwise, `['*']`
   * for any value. A design needs a rule for each value but the first, which is the default, or an `@unstyled` with the name.
   */
  readonly attributes?: Readonly<Record<string, readonly string[]>>;
  /** Attributes from the list above that a design may use and may ignore, because the layout in `ui` does the work. */
  readonly optional?: readonly string[];
  /**
   * Layout only: styled by `structure.css` in `ui`, so designs have nothing to add. `true` for the whole component, or
   * the names of the slots.
   */
  readonly structural?: true | readonly string[];
  /**
   * Axes that stand on the elements of other components, such as `data-layer` on a menu and on a dialog. A design may then
   * write them without a slot.
   */
  readonly everywhere?: readonly string[];
  /** Elements without a slot that this component styles, because an app or a CMS wrote them: `h2`, `p`. A design needs a rule for each. */
  readonly elements?: readonly string[];
}
