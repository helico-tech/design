import type * as React from 'react';
import type { skeletonSpec } from './skeleton.spec';

export interface SkeletonProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  /** `text` for lines, `block` for a picture or a card, `circle` for an `Avatar`, or for a mark as high as a line. */
  shape?: (typeof skeletonSpec.axes.shape)[number];
  /** How many lines of text it is high, in the size of the text around it. */
  lines?: number;
  /** Part of the room that there is. The last of several lines is always shorter. */
  width?: (typeof skeletonSpec.attributes.width)[number];
  /**
   * Something as large as what will come, for example an `Avatar` without a picture. It takes that room, and nobody sees,
   * hears or reaches it. With this the page cannot jump.
   */
  children?: React.ReactNode;
}

/**
 * The place of something that is still coming, in its size, so that nothing moves when it is there. It says nothing to a
 * screen reader: put `aria-busy` on the part of the page that loads. A `Table` does all this by itself with `loading`.
 */
export function Skeleton({
  shape = 'text',
  lines = 1,
  width = 'full',
  children,
  ...props
}: SkeletonProps): React.ReactElement {
  return (
    <span {...props} aria-hidden="true" data-slot="skeleton" data-shape={shape} data-width={width}>
      {children ? <span inert>{children}</span> : null}
      {children
        ? null
        : // oxlint-disable-next-line react/no-array-index-key -- Empty lines, which are all the same.
          Array.from({ length: shape === 'circle' ? 1 : lines }, (_, line) => (
            <span key={line} data-slot="skeleton-line" />
          ))}
    </span>
  );
}
