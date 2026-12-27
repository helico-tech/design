'use client';

import * as React from 'react';
import { tabStops } from '../core/focus';
import { markOverflow } from '../core/overflow-marks';
import { useOwnElement } from '../core/use-own-element';
import type { proseSpec } from './prose.spec';

type Axes = typeof proseSpec.axes;

export interface ProseProps extends React.ComponentProps<'div'> {
  /** The size of the text. `sm` for a note or a comment, `lg` for a page that is only to read. */
  size?: Axes['size'][number];
  /** `none` inside a `Container` or a card that has the right width. */
  measure?: Axes['measure'][number];
}

/**
 * A wide table and long code scroll in a box of their own, and Safari lets nobody go there with the keyboard. Nobody can
 * give a prop to this HTML, so they become a tab stop here, as long as there is something to scroll. They also say at which
 * end there is more, as in `Tabs`.
 */
function useScrollStops(prose: HTMLElement | null): void {
  React.useEffect(() => {
    if (!prose) return;
    // Those of the app are not ours to take away.
    const ours = new Set<Element>();
    const update = (part: Element): void => {
      markOverflow(part);
      // WebKit rounds the size of the content up and that of the box down, so one pixel says nothing.
      const scrolls = part.scrollWidth > part.clientWidth + 1 && !part.querySelector(tabStops);
      if (scrolls && !part.hasAttribute('tabindex')) {
        ours.add(part);
        part.setAttribute('tabindex', '0');
      } else if (!scrolls && ours.delete(part)) part.removeAttribute('tabindex');
    };
    const sizes = new ResizeObserver((entries) => {
      for (const { target } of entries) update(target);
    });
    // Not those of a component in the text.
    const isOurs = (part: Element): boolean => part.matches('table, pre') && part.closest('[data-slot]') === prose;
    const find = (): void => {
      sizes.disconnect();
      for (const part of prose.querySelectorAll('table, pre')) if (isOurs(part)) sizes.observe(part);
    };
    find();
    const scroll = ({ target }: Event): void => {
      if (target instanceof Element && isOurs(target)) markOverflow(target);
    };
    // It does not come up from the part that scrolls, so it is heard on its way down.
    prose.addEventListener('scroll', scroll, { capture: true, passive: true });
    const content = new MutationObserver(find);
    content.observe(prose, { childList: true, subtree: true });
    return () => {
      sizes.disconnect();
      content.disconnect();
      prose.removeEventListener('scroll', scroll, { capture: true });
      for (const part of ours) part.removeAttribute('tabindex');
    };
  }, [prose]);
}

/**
 * HTML that somebody wrote elsewhere, in a CMS or in Markdown: headings, lists, quotes, code, pictures, tables and notes
 * without components. A component in it looks as it does outside. Clean the HTML before it comes here: this shows what it
 * gets.
 */
export function Prose({ size = 'md', measure = 'normal', ref, ...props }: ProseProps): React.ReactElement {
  const [prose, setProse] = useOwnElement(ref);
  useScrollStops(prose);
  return <div {...props} ref={setProse} data-slot="prose" data-size={size} data-measure={measure} />;
}
