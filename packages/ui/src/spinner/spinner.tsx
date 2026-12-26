'use client';

import * as React from 'react';
import { useChoiceSize } from '../core/control-size';
import { hasContent } from '../core/has-content';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import type { spinnerSpec } from './spinner.spec';

export interface SpinnerProps extends React.ComponentProps<'span'> {
  /** Words beside it: "Looking for ships". */
  children?: React.ReactNode;
  /** For people who hear the page, when there are no words to see. Without it: "Loading". */
  label?: string;
  /** Leave it out to follow the container. `lg` is for a page or a pane that is still empty. */
  size?: (typeof spinnerSpec.axes.size)[number];
  /** Milliseconds before it shows, so that a quick answer does not flash. It keeps its room from the start. */
  delay?: number;
}

/** Something is going on, and nobody knows for how long. When the shape of what comes is known, use `Skeleton`. */
export function Spinner({ children, label, size, delay = 0, ...props }: SpinnerProps): React.ReactElement {
  const { strings } = useDesign();
  const inherited = useChoiceSize();
  const [waited, setWaited] = React.useState(delay <= 0);
  React.useEffect(() => {
    if (waited) return;
    const timer = setTimeout(() => setWaited(true), delay);
    return () => clearTimeout(timer);
  }, [waited, delay]);
  const hasWords = hasContent(children);
  return (
    // A person hears it when words come into it, so they come with the picture.
    <span
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- An `output` belongs to a form.
      role="status"
      {...props}
      data-slot="spinner"
      data-size={size ?? inherited}
      data-waiting={waited ? undefined : ''}
    >
      <Icon name="spinner" />
      {hasWords ? <span data-slot="spinner-label">{children}</span> : null}
      {hasWords || !waited ? null : <span data-visually-hidden="">{label ?? strings.loading}</span>}
    </span>
  );
}
