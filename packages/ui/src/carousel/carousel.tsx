'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- Labelled slide groups and a keyboard-scrollable viewport. */

import * as React from 'react';
import { Button } from '../button/button';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useOverflowMarks } from '../core/overflow-marks';
import { useScrollTabStop } from '../core/use-scroll-tab-stop';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

export interface CarouselProps extends Omit<React.ComponentProps<'section'>, 'aria-label'> {
  label: string;
  /** How many whole slides fit. A vertical carousel needs a block size on the viewport. */
  itemsPerView?: number;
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

/** A row that snaps to slides. It never advances by itself. */
export function Carousel({
  label,
  itemsPerView = 1,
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
  const blocked = useDisabled(disabled);
  const items = React.Children.toArray(children);
  const perView = Number.isFinite(itemsPerView) ? Math.max(1, Math.floor(itemsPerView)) : 1;
  const last = Math.max(0, items.length - perView);
  const vertical = orientation === 'vertical';
  const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null);
  const [index, setIndex] = React.useState(0);
  const [visible, setVisible] = React.useState<readonly number[] | null>(null);
  const position = React.useRef(0);
  const measure = React.useEffectEvent(() => {
    if (!viewport) return;
    const frame = viewport.getBoundingClientRect();
    const rtl = !vertical && getComputedStyle(viewport).direction === 'rtl';
    let nearest = 0;
    let gap = Infinity;
    const seen: number[] = [];
    for (const [at, slide] of Array.from(viewport.children).entries()) {
      const box = slide.getBoundingClientRect();
      const overlap = vertical
        ? Math.min(box.bottom, frame.bottom) - Math.max(box.top, frame.top)
        : Math.min(box.right, frame.right) - Math.max(box.left, frame.left);
      if (overlap > 1) seen.push(at);
      else if (slide.contains(viewport.ownerDocument.activeElement)) viewport.focus({ preventScroll: true });
      const distance = Math.abs(vertical ? box.top - frame.top : rtl ? box.right - frame.right : box.left - frame.left);
      if (distance < gap) {
        nearest = at;
        gap = distance;
      }
    }
    const next = Math.min(last, nearest);
    setVisible((prior) => (prior?.length === seen.length && prior.every((one, at) => one === seen[at]) ? prior : seen));
    if (next !== position.current) {
      position.current = next;
      setIndex(next);
      onIndexChange?.(next);
    }
  });

  React.useLayoutEffect(() => {
    if (!viewport) return;
    const update = (): void => measure();
    update();
    const resize = new ResizeObserver(update);
    resize.observe(viewport);
    viewport.addEventListener('scroll', update, { passive: true });
    return () => {
      resize.disconnect();
      viewport.removeEventListener('scroll', update);
    };
  }, [viewport, items.length, perView, orientation]);
  useOverflowMarks(vertical ? null : viewport);
  const tabStop = useScrollTabStop(viewport);

  const go = (next: number): void => {
    if (!viewport || blocked) return;
    const place = loop ? (next + last + 1) % (last + 1) : Math.max(0, Math.min(last, next));
    const slide = viewport.children[place];
    if (!slide) return;
    const frame = viewport.getBoundingClientRect();
    const box = slide.getBoundingClientRect();
    const rtl = getComputedStyle(viewport).direction === 'rtl';
    viewport.scrollBy(
      vertical
        ? { top: box.top - frame.top, behavior: 'instant' }
        : { left: rtl ? box.right - frame.right : box.left - frame.left, behavior: 'instant' },
    );
  };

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
                onClick={() => go(index - 1)}
              />
              <IconButton
                label={strings.carouselNext}
                icon={<Icon name={vertical ? 'scrollDown' : 'forward'} />}
                disabled={blocked || last === 0 || (!loop && index === last)}
                onClick={() => go(index + 1)}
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
          go(event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === previous ? index - 1 : index + 1);
        }}
      >
        {items.map((item, at) => (
          <div
            data-slot="carousel-slide"
            key={React.isValidElement(item) ? item.key : at}
            role="group"
            aria-roledescription={strings.carouselSlideRole}
            aria-label={atLabel(at)}
            inert={visible ? !visible.includes(at) : at >= perView}
          >
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}
