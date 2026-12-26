export const componentStates = [
  'active',
  'disabled',
  'focus',
  'highlighted',
  'hover',
  'invalid',
  'loading',
  'open',
  'pressed',
  'readonly',
  'selected',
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
  /** Layout only: styled by `structure.css` in `ui`, so designs have nothing to add. */
  readonly structural?: true;
}
