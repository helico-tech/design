import type * as React from 'react';

/**
 * Words for people who hear the page, where the eye has enough with an icon or a place. When nobody sees why the words are
 * there, everybody needs them: then write them on the page.
 */
export function VisuallyHidden(props: React.ComponentProps<'span'>): React.ReactElement {
  return <span {...props} data-slot="visually-hidden" data-visually-hidden="" />;
}
