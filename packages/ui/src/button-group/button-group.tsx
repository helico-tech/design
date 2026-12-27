import type * as React from 'react';
import { hasContent } from '../core/has-content';
import type { buttonGroupSpec } from './button-group.spec';

export interface ButtonGroupProps extends Omit<React.ComponentProps<'div'>, 'aria-label'> {
  /** What the buttons are about, for example "Zoom". */
  label: string;
  orientation?: (typeof buttonGroupSpec.axes.orientation)[number];
  /** `false` for buttons that belong together and do not share an edge. */
  attached?: boolean;
}

/**
 * Actions about one thing, side by side. To choose one of a few use `SegmentedControl`, for things that are on or off
 * `ToggleGroup`, and for a whole bar `Toolbar`.
 */
export function ButtonGroup({
  label,
  orientation = 'horizontal',
  attached = true,
  ...props
}: ButtonGroupProps): React.ReactElement {
  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
      role="group"
      {...props}
      aria-label={label}
      data-slot="button-group"
      data-orientation={orientation}
      data-attached={attached ? '' : undefined}
    />
  );
}

/** Words between the buttons that are no button, such as "100%". */
export function ButtonGroupText({ children, ...props }: React.ComponentProps<'span'>): React.ReactElement | null {
  if (!hasContent(children)) return null;
  return (
    <span {...props} data-slot="button-group-text">
      {children}
    </span>
  );
}
