import type * as React from 'react';
import type { headingSpec } from './heading.spec';

export type HeadingSize = (typeof headingSpec.axes.size)[number];

export interface HeadingProps extends React.ComponentProps<'h2'> {
  /** Its place in the page, without gaps: 2 under the title of the app, 3 under that. It is no size. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Leave it out to follow the level. `xl` and `display` are for pages that people read, not for tools. */
  size?: HeadingSize;
  /** Makes it a link to itself, so that people can send this place to somebody. It needs an `id`. */
  anchor?: boolean;
}

const sizeOf = (level: number): HeadingSize => (level === 1 ? 'lg' : level === 2 ? 'md' : 'sm');

/** The name of a part of a page. The parts of an app that have a title draw their own. */
export function Heading({ level = 2, size, anchor = false, id, children, ...props }: HeadingProps): React.ReactElement {
  const Element = `h${level}` as const;
  return (
    <Element {...props} id={id} data-slot="heading" data-size={size ?? sizeOf(level)}>
      {anchor && id ? (
        <a href={`#${id}`} data-slot="heading-anchor">
          {children}
        </a>
      ) : (
        children
      )}
    </Element>
  );
}
