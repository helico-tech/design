import * as React from 'react';
import { useOwnElement } from './use-own-element';
import { useScrollTabStop } from './use-scroll-tab-stop';

interface ScrollPartProps extends React.ComponentProps<'div'> {
  /** The `data-slot` of the component that it is a part of. */
  slot: string;
}

/** The part of a layer that scrolls, between a title and buttons that stay in view. */
export function ScrollPart({ slot, ref, ...props }: ScrollPartProps): React.ReactElement {
  const [element, setElement] = useOwnElement(ref);
  const tabStop = useScrollTabStop(element);
  // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Only when the keyboard could not scroll it otherwise.
  return <div {...props} ref={setElement} data-slot={slot} tabIndex={tabStop ? 0 : undefined} />;
}
