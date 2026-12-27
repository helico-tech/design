import type * as React from 'react';
import type { proseSpec } from './prose.spec';

type Axes = typeof proseSpec.axes;

export interface ProseProps extends React.ComponentProps<'div'> {
  /** The size of the text. `sm` for a note or a comment, `lg` for a page that is only to read. */
  size?: Axes['size'][number];
  /** `none` inside a `Container` or a card that has the right width. */
  measure?: Axes['measure'][number];
}

/**
 * HTML that somebody wrote elsewhere, in a CMS or in Markdown: headings, lists, quotes, code, pictures, tables and notes
 * without components. A component in it looks as it does outside. Clean the HTML before it comes here: this shows what it
 * gets.
 */
export function Prose({ size = 'md', measure = 'normal', ...props }: ProseProps): React.ReactElement {
  return <div {...props} data-slot="prose" data-size={size} data-measure={measure} />;
}
