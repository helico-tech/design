'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- Labelled slide groups and a keyboard-scrollable viewport. */

import * as React from 'react';
import { Button } from '../button/button';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useOverflowMarks } from '../core/overflow-marks';
import { useScrollTabStop } from '../core/use-scroll-tab-stop';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

export interface CarouselProps extends Omit<React.ComponentProps<'section'>, 'aria-label'> {
  label: string;
  /** How many whole slides fit. A vertical carousel needs a block size on the viewport. */
  itemsPerView?: number;
  /** Zero-based index of the first slide in view. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  loop?: boolean;
  controls?: 'buttons' | 'dots' | 'both' | 'none';
  orientation?: 'horizontal' | 'vertical';
  disabled?: boolean;
}

export type CarouselItemProps = React.ComponentProps<'div'>;

/** Optional container for the content of a slide. */
export function CarouselItem(props: CarouselItemProps): React.ReactElement {
  return <div {...props} data-slot="carousel-item" />;
}

function Slide({
  instead,
  ...props
}: React.ComponentProps<'div'> & { instead: () => HTMLElement | null }): React.ReactElement {
  const part = useFocusAfterRemoval<HTMLDivElement>(undefined, instead);
  return <div {...props} ref={part} data-slot="carousel-slide" />;
}

function slideAxis(viewport: HTMLDivElement, vertical: boolean) {
  const frame = viewport.getBoundingClientRect();
  const style = getComputedStyle(viewport);
  const from = vertical ? style.paddingTop : style.paddingLeft;
  const to = vertical ? style.paddingBottom : style.paddingRight;
  const edge = vertical ? frame.top + viewport.clientTop : frame.left + viewport.clientLeft;
  const min = edge + (parseFloat(from) || 0);
  const max = edge + (vertical ? viewport.clientHeight : viewport.clientWidth) - (parseFloat(to) || 0);
  const rtl = !vertical && style.direction === 'rtl';
  const distance = (box: DOMRect): number => (vertical ? box.top - min : rtl ? box.right - max : box.left - min);
  return { min, max, from, to, distance };
}

function move(viewport: HTMLDivElement, place: number, vertical: boolean): void {
  const slide = viewport.children[place];
  if (!slide) return;
  const axis = slideAxis(viewport, vertical);
  // Snap at the content edge, where the grid sizes its slides, not in the viewport padding.
  if (vertical) {
    viewport.style.scrollPaddingTop = axis.from;
    viewport.style.scrollPaddingBottom = axis.to;
  } else {
    viewport.style.scrollPaddingLeft = axis.from;
    viewport.style.scrollPaddingRight = axis.to;
  }
  const delta = axis.distance(slide.getBoundingClientRect());
  viewport.scrollBy(vertical ? { top: delta, behavior: 'instant' } : { left: delta, behavior: 'instant' });
}

/** A row that snaps to slides. It never advances by itself. */
export function Carousel({
  label,
  itemsPerView = 1,
  index: ownIndex,
  defaultIndex = 0,
  onIndexChange,
  loop,
  controls = 'buttons',
  orientation = 'horizontal',
  disabled,
  children,
  ref,
  style,
  ...props
}: CarouselProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const field = useFieldControl('group', undefined, false);
  const blocked = useDisabled(disabled || field?.disabled);
  const items = React.Children.toArray(children);
  const perView = Number.isFinite(itemsPerView) ? Math.max(1, Math.floor(itemsPerView)) : 1;
  const last = Math.max(0, items.length - perView);
  const vertical = orientation === 'vertical';
  const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null);
  const bound = (candidate: number): number =>
    Number.isFinite(candidate) ? Math.min(last, Math.max(0, Math.trunc(candidate))) : 0;
  const [inside, setInside] = React.useState(defaultIndex);
  const controlled = ownIndex !== undefined;
  const index = bound(ownIndex ?? inside);
  const target = React.useRef(index);
  const [visible, setVisible] = React.useState<readonly number[] | null>(null);
  const settleFrame = React.useRef(0);

  const measure = React.useEffectEvent((notify: boolean) => {
    if (!viewport) return;
    const axis = slideAxis(viewport, vertical);
    let nearest = 0;
    let gap = Infinity;
    const seen: number[] = [];
    for (const [at, slide] of Array.from(viewport.children).entries()) {
      const box = slide.getBoundingClientRect();
      const overlap = vertical
        ? Math.min(box.bottom, axis.max) - Math.max(box.top, axis.min)
        : Math.min(box.right, axis.max) - Math.max(box.left, axis.min);
      if (overlap > 1) seen.push(at);
      if ((overlap <= 1 || blocked) && slide.contains(viewport.ownerDocument.activeElement)) {
        viewport.focus({ preventScroll: true });
      }
      const distance = Math.abs(axis.distance(box));
      if (distance < gap) {
        nearest = at;
        gap = distance;
      }
    }
    const next = Math.min(last, nearest);
    setVisible((prior) => (prior?.length === seen.length && prior.every((one, at) => one === seen[at]) ? prior : seen));
    if (!notify || blocked || next === target.current) return;
    if (controlled) {
      onIndexChange?.(next);
      cancelAnimationFrame(settleFrame.current);
      settleFrame.current = requestAnimationFrame(() => move(viewport, target.current, vertical));
    } else {
      target.current = next;
      setInside(next);
      onIndexChange?.(next);
    }
  });

  React.useLayoutEffect(() => {
    if (!viewport) return;
    target.current = index;
    move(viewport, index, vertical);
    // oxlint-disable-next-line react/set-state-in-effect -- Read the actual range after moving the native viewport, before paint.
    measure(false);
  }, [viewport, index, vertical, perView, items.length, blocked]);
  React.useLayoutEffect(() => {
    if (!viewport) return;
    let settleScroll: ReturnType<typeof setTimeout>;
    const update = (): void => {
      measure(false);
      clearTimeout(settleScroll);
      settleScroll = setTimeout(() => measure(true), 100);
    };
    const resize = new ResizeObserver(() => {
      move(viewport, target.current, vertical);
      measure(false);
    });
    resize.observe(viewport);
    viewport.addEventListener('scroll', update, { passive: true });
    return () => {
      clearTimeout(settleScroll);
      resize.disconnect();
      viewport.removeEventListener('scroll', update);
      cancelAnimationFrame(settleFrame.current);
    };
  }, [viewport, vertical]);
  useOverflowMarks(viewport, vertical ? 'block' : 'inline');
  const tabStop = useScrollTabStop(viewport);

  const go = (desired: number): void => {
    if (!viewport || blocked) return;
    const place = loop ? (desired + last + 1) % (last + 1) : bound(desired);
    if (place === (controlled ? index : target.current)) return;
    if (!controlled) {
      target.current = place;
      move(viewport, place, vertical);
      setInside(place);
    }
    onIndexChange?.(place);
  };
  const step = (amount: number): void => go((controlled ? index : target.current) + amount);

  const sizing = useCssVariables<HTMLElement>({ '--ui-carousel-per-view': perView }, ref);
  const number = numberFormatter(locale);
  const atLabel = (slide: number): string =>
    fill(strings.carouselSlide, { index: number.format(slide + 1), total: number.format(items.length) });
  return (
    <section
      {...props}
      {...sizing}
      style={{ ...style, ...sizing.style }}
      aria-label={label}
      aria-labelledby={field?.labelId}
      aria-describedby={props['aria-describedby'] ?? field?.describedBy}
      aria-roledescription={strings.carouselRole}
      data-slot="carousel"
      data-controls={controls}
      data-orientation={orientation}
      data-disabled={blocked ? '' : undefined}
    >
      {controls !== 'none' && (
        <div data-slot="carousel-controls">
          {(controls === 'buttons' || controls === 'both') && (
            <>
              <IconButton
                label={strings.carouselPrevious}
                icon={<Icon name={vertical ? 'scrollUp' : 'back'} />}
                disabled={blocked || last === 0 || (!loop && index === 0)}
                onClick={() => step(-1)}
              />
              <IconButton
                label={strings.carouselNext}
                icon={<Icon name={vertical ? 'scrollDown' : 'forward'} />}
                disabled={blocked || last === 0 || (!loop && index === last)}
                onClick={() => step(1)}
              />
            </>
          )}
          {(controls === 'dots' || controls === 'both') && items.length > 0 && (
            <div data-slot="carousel-dots">
              {Array.from({ length: last + 1 }, (_, at) => (
                <Button
                  key={at}
                  aria-current={index === at ? 'true' : undefined}
                  aria-label={atLabel(at)}
                  disabled={blocked}
                  variant="ghost"
                  size="sm"
                  onClick={() => go(at)}
                >
                  <span data-slot="carousel-dot" data-current={index === at ? '' : undefined} aria-hidden="true">
                    •
                  </span>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      <output data-visually-hidden="">{items.length ? atLabel(index) : ''}</output>
      <div
        ref={setViewport}
        data-slot="carousel-viewport"
        role="group"
        aria-label={strings.carouselSlides}
        tabIndex={tabStop || controls === 'none' ? 0 : -1}
        onKeyDown={(event) => {
          if (blocked || event.target !== event.currentTarget || event.defaultPrevented) return;
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const previous = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
          const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
          if (![previous, next, 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          if (event.key === 'Home' || event.key === 'End') go(event.key === 'Home' ? 0 : last);
          else step(event.key === previous ? -1 : 1);
        }}
      >
        {items.map((item, at) => (
          <Slide
            instead={() => viewport}
            key={React.isValidElement(item) ? item.key : at}
            role="group"
            aria-roledescription={strings.carouselSlideRole}
            aria-label={atLabel(at)}
            inert={blocked || (visible ? !visible.includes(at) : at < index || at >= index + perView)}
          >
            {item}
          </Slide>
        ))}
      </div>
    </section>
  );
}
