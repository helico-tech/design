'use client';

import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import * as React from 'react';
import { useCssVariables } from '../core/use-css-variables';
import { useDesign } from '../design/provider';

interface ShowMoreControl extends Omit<React.ComponentProps<'div'>, 'children'> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export type ShowMoreProps = ShowMoreControl &
  (
    | {
        /** The plain text to shorten without breaking its meaning or moving interactive children. */
        children: string;
        /** Maximum preview height in CSS pixels. */
        maxHeight?: number;
        /** Maximum lines in place of a height. */
        lines?: number;
        count?: never;
      }
    | {
        /** Each top-level child is one item. Give stable keys to changing items. */
        children: React.ReactNode;
        /** How many items to leave visible. */
        count: number;
        maxHeight?: never;
        lines?: never;
      }
  );

/** A preview followed by a disclosure. A closed remainder is searchable where the browser supports it. */
export function ShowMore({
  children,
  maxHeight,
  lines,
  count,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: ShowMoreProps): React.ReactElement {
  const { strings } = useDesign();
  const text = count === undefined;
  const unit = text ? (lines === undefined ? 'height' : 'lines') : 'items';
  const items = text ? [] : React.Children.toArray(children);
  const visible = Math.max(0, Math.floor(count ?? 0));
  const preview = useCssVariables<HTMLDivElement>({
    '--ui-preview-height': text && lines === undefined ? Math.max(0, maxHeight ?? 96) : null,
    '--ui-preview-lines': lines === undefined ? null : Math.max(1, Math.floor(lines)),
  });
  const trigger = React.useRef<HTMLButtonElement>(null);
  const sample = React.useRef<HTMLSpanElement>(null);
  const [cut, setCut] = React.useState<{ source: string; visible: number }>();
  React.useLayoutEffect(() => {
    const element = preview.ref.current;
    const full = sample.current;
    if (!text || !element || !full || typeof children !== 'string') return;
    const measure = (): void => {
      if (!element.getClientRects().length) return;
      const limit = Number.parseFloat(getComputedStyle(element).maxBlockSize);
      if (!Number.isFinite(limit)) return;
      const box = full.getBoundingClientRect();
      let low = 0;
      let high = children.length;
      const words = full.firstChild;
      if (box.height <= limit + 0.5 || !(words instanceof Text)) low = high;
      else {
        const range = document.createRange();
        range.setStart(words, 0);
        // A clipped copy of the full text still gives find-in-page and screen readers words it cannot show.
        while (low < high) {
          const end = Math.ceil((low + high) / 2);
          range.setEnd(words, end);
          if (range.getBoundingClientRect().bottom <= box.top + limit + 0.5) low = end;
          else high = end - 1;
        }
      }
      if (low < children.length && /[\\uD800-\\uDBFF]/u.test(children[low - 1] ?? '')) low -= 1;
      setCut((current) =>
        current?.source === children && current.visible === low ? current : { source: children, visible: low },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(full);
    return () => observer.disconnect();
  }, [text, preview.ref, children, maxHeight, lines]);

  const limit = cut?.source === children ? cut?.visible : undefined;
  const toggles =
    text && typeof children === 'string' ? limit === undefined || limit < children.length : items.length > visible;
  return (
    <BaseCollapsible.Root
      {...props}
      data-slot="show-more"
      data-unit={unit}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
    >
      <div {...preview} data-slot="show-more-preview">
        {text && typeof children === 'string' ? (
          <>
            {children.slice(0, limit)}
            <span ref={sample} data-slot="show-more-measure" aria-hidden="true">
              {children}
            </span>
          </>
        ) : (
          items.slice(0, visible)
        )}
      </div>
      {toggles ? (
        <>
          <BaseCollapsible.Trigger
            ref={trigger}
            data-slot="show-more-trigger"
            onClick={() => trigger.current?.focus({ preventScroll: true })}
          >
            <span data-slot="show-more-expand">{strings.expand}</span>
            <span data-slot="show-more-collapse">{strings.showLess}</span>
          </BaseCollapsible.Trigger>
          <BaseCollapsible.Panel hiddenUntilFound data-slot="show-more-panel">
            <div data-slot="show-more-content">{text ? children : items.slice(visible)}</div>
          </BaseCollapsible.Panel>
        </>
      ) : null}
    </BaseCollapsible.Root>
  );
}
