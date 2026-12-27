import type * as React from 'react';

export interface AspectRatioProps extends React.ComponentProps<'div'> {
  /** Width divided by height: `16 / 9`. */
  ratio: number;
}

/**
 * Keeps a place of the same shape at every width, for a map or a film. A picture has its own with `Image`.
 *
 * An empty drawing makes the height and not a `style`: a strict content policy blocks that in the HTML of a server, and
 * the page would jump when React has started.
 */
export function AspectRatio({ ratio, children, ...props }: AspectRatioProps): React.ReactElement {
  const width = 1000;
  const height = Number.isFinite(ratio) && ratio > 0 ? Math.round(width / ratio) : width;
  return (
    <div {...props} data-slot="aspect-ratio">
      <svg viewBox={`0 0 ${width} ${height}`} data-slot="aspect-ratio-size" aria-hidden="true" />
      {children}
    </div>
  );
}
