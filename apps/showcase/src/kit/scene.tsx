import type * as React from 'react';
import { addressOf, useShowcase } from '../settings';
import { SmallWindow } from './small-window';

export interface SceneProps {
  /** `<component>/<name>`, where `name` is a key of `scenes` in the kit file of that component. */
  id: string;
  height: 240 | 320 | 480 | 640 | 720 | 1080;
  /** Narrower than the page, for the phone layout. */
  width?: 390 | 860;
}

/**
 * A layer that is open, or a whole app frame, in a document of its own. In the page itself an open dialog would make
 * everything else unreachable, and a frame would not know its own width.
 */
export function Scene({ id, height, width }: SceneProps): React.ReactElement {
  // The settings are in the address, and the frame must follow them.
  const { settings } = useShowcase();
  // People look at many scenes on one page, so a whole app is a small window there. In a frame of its own it is not.
  const isSmall = !settings.embed && height >= 640 && !width;
  const source = addressOf(`/kit/${id}`, {
    embed: '1',
    window: new URLSearchParams(location.search).get('window') ?? 'active',
  });
  return (
    <figure className="kit-scene">
      <figcaption>
        <a href={source} target="_blank" rel="noreferrer">
          {id}
        </a>
      </figcaption>
      {isSmall ? (
        <SmallWindow title={id} source={source} width={1280} height={height} />
      ) : (
        // oxlint-disable-next-line react/iframe-missing-sandbox -- Our own page, which needs its scripts and its origin.
        <iframe title={id} src={source} data-height={height} data-width={width} />
      )}
    </figure>
  );
}

/**
 * A popup that opens takes the focus and scrolls to its chosen row, and the browser then also scrolls every page around
 * the frame. In a page with many scenes the last one would win, so in a frame this keeps the pages around it where they
 * are.
 */
export function keepPagesAroundStill(): void {
  const around: Window[] = [];
  for (let page: Window = window; page.parent !== page; page = page.parent) around.push(page.parent);
  if (around.length === 0) return;

  const keepStill = (scroll: () => void): void => {
    const places = around.map((page) => [page, page.scrollX, page.scrollY] as const);
    scroll();
    for (const [page, x, y] of places) page.scrollTo(x, y);
  };
  // oxlint-disable-next-line typescript/unbound-method -- Called with the right `this` below.
  const { scrollIntoView } = Element.prototype;
  // oxlint-disable-next-line typescript/unbound-method -- Called with the right `this` below.
  const { focus } = HTMLElement.prototype;
  Element.prototype.scrollIntoView = function scrollInFrame(this: Element, ...options): void {
    keepStill(() => scrollIntoView.apply(this, options));
  };
  HTMLElement.prototype.focus = function focusInFrame(this: HTMLElement, options): void {
    // Safari scrolls some time after `focus` is done, so the scrolling is a step of its own here.
    focus.call(this, { ...options, preventScroll: true });
    if (!options?.preventScroll) this.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
}
