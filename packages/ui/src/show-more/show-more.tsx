'use client';

import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import * as React from 'react';
import { scrollParent } from '../core/scroll-parent';
import { tabStops } from '../core/focus';
import { useControlled } from '../core/use-controlled';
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
        /** Paragraphs, links or Prose stay mounted. Links in the clipped part can only be used after opening. Find-in-page only expands plain text. */
        children: React.ReactNode;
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

// Rich text can also contain native disclosures and app-supplied tab stops.
const richStops = `${tabStops}, :is(summary, audio[controls], video[controls], iframe, [contenteditable]:not([contenteditable="false"]), [tabindex]):not([tabindex^="-"], [inert], [inert] *)`;

/** Text rectangles reflect each descendant's font and line height, unlike the preview's own 1lh. */
function richLineLimit(content: HTMLElement, count: number): number | undefined {
  const walker = content.ownerDocument.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = content.ownerDocument.createRange();
  const fragments: DOMRect[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    fragments.push(...[...range.getClientRects()].filter((rect) => rect.width && rect.height));
  }
  if (!fragments.length) return undefined;
  const lines: { top: number; bottom: number; center: number }[] = [];
  for (const rect of fragments.toSorted((a, b) => a.top + a.bottom - b.top - b.bottom)) {
    const center = (rect.top + rect.bottom) / 2;
    const line = lines.at(-1);
    if (line && center < line.bottom && line.center > rect.top) {
      line.top = Math.min(line.top, rect.top);
      line.bottom = Math.max(line.bottom, rect.bottom);
    } else {
      lines.push({ top: rect.top, bottom: rect.bottom, center });
    }
  }
  const last = lines[count - 1];
  const next = lines[count];
  if (!last || !next) return Infinity;
  return last.bottom <= next.top ? last.bottom : (last.bottom + next.top) / 2;
}

/** A preview followed by a disclosure. A closed plain-text remainder is searchable where the browser supports it. */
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
  const bySize = count === undefined;
  const plain = bySize && typeof children === 'string';
  const rich = bySize && !plain;
  const [expanded, setExpanded] = useControlled(open, defaultOpen ?? false, onOpenChange);
  const richId = React.useId();
  const unit = bySize ? (lines === undefined ? 'height' : 'lines') : 'items';
  const items = bySize ? [] : React.Children.toArray(children);
  const visible = Math.max(0, Math.floor(count ?? 0));
  const preview = useCssVariables<HTMLDivElement>({
    '--ui-preview-height': bySize && lines === undefined ? Math.max(0, maxHeight ?? 96) : null,
    '--ui-preview-lines': lines === undefined ? null : Math.max(1, Math.floor(lines)),
  });
  const trigger = React.useRef<HTMLButtonElement>(null);
  const sample = React.useRef<HTMLSpanElement>(null);
  const richContent = React.useRef<HTMLDivElement>(null);
  const [richClipped, setRichClipped] = React.useState(true);
  const closeAt = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const button = trigger.current;
    if (expanded || closeAt.current === null || !button) return;
    const top = closeAt.current;
    closeAt.current = null;
    scrollParent(button)?.scrollBy({ top: button.getBoundingClientRect().top - top, behavior: 'instant' });
  }, [expanded]);
  React.useLayoutEffect(() => {
    const frame = preview.ref.current;
    const content = richContent.current;
    if (!rich || !frame || !content) return;
    // The server can't tell which controls fit. Until the first measurement the preview has no tab stops.
    content.inert = false;
    const hidden = new Set<HTMLElement>();
    const measure = (): void => {
      const frameTop = frame.getBoundingClientRect().top;
      const limit = Number.parseFloat(getComputedStyle(frame, '::before').blockSize);
      if (!frame.getClientRects().length || !Number.isFinite(limit)) return;
      const lineBottom = lines === undefined ? undefined : richLineLimit(content, Math.max(1, Math.floor(lines)));
      const height =
        lineBottom === Infinity
          ? content.getBoundingClientRect().height
          : Math.max(0, (lineBottom ?? frameTop + limit) - frameTop);
      if (lines !== undefined) frame.style.setProperty('--ui-rich-preview-height', `${height}px`);
      const bottom = frameTop + height + 0.5;
      const clipped = lineBottom !== Infinity && content.getBoundingClientRect().bottom > bottom;
      setRichClipped(clipped);
      if (clipped && !expanded) {
        for (const part of content.querySelectorAll<HTMLElement>(richStops)) {
          if (![...part.getClientRects()].some((box) => box.bottom > bottom)) continue;
          if (part.contains(part.ownerDocument.activeElement)) trigger.current?.focus({ preventScroll: true });
          part.inert = true;
          hidden.add(part);
        }
      }
      for (const part of hidden) {
        if (clipped && part.isConnected && [...part.getClientRects()].some((box) => box.bottom > bottom)) continue;
        part.inert = false;
        hidden.delete(part);
      }
    };
    measure();
    // Not the frame: `measure` sets its height, and the browser would report a loop.
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    const mutations = new MutationObserver(measure);
    mutations.observe(content, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'tabindex', 'disabled', 'hidden', 'class', 'style', 'open'],
    });
    return () => {
      observer.disconnect();
      mutations.disconnect();
      frame.style.removeProperty('--ui-rich-preview-height');
      for (const part of hidden) part.inert = false;
    };
  }, [rich, expanded, preview.ref, children, maxHeight, lines]);
  const [cut, setCut] = React.useState<{ source: string; visible: number }>();
  React.useLayoutEffect(() => {
    const element = preview.ref.current;
    const full = sample.current;
    if (!plain || !element || !full || typeof children !== 'string') return;
    const measure = (): void => {
      if (!element.getClientRects().length) return;
      const limit = Number.parseFloat(getComputedStyle(element, '::before').blockSize);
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
      if (low < children.length && /[\uD800-\uDBFF]/u.test(children[low - 1] ?? '')) low -= 1;
      setCut((current) =>
        current?.source === children && current.visible === low ? current : { source: children, visible: low },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(full);
    return () => observer.disconnect();
  }, [plain, preview.ref, children, maxHeight, lines]);

  const limit = cut?.source === children ? cut?.visible : undefined;
  const toggles =
    plain && typeof children === 'string'
      ? limit === undefined || limit < children.length
      : rich
        ? richClipped
        : items.length > visible;
  const button = toggles ? (
    <BaseCollapsible.Trigger
      ref={trigger}
      data-slot="show-more-trigger"
      {...(rich ? { 'aria-controls': richId } : {})}
      onClick={() => trigger.current?.focus({ preventScroll: true })}
    >
      <span data-slot="show-more-expand">{strings.expand}</span>
      <span data-slot="show-more-collapse">{strings.showLess}</span>
    </BaseCollapsible.Trigger>
  ) : null;
  const panel =
    !rich && toggles ? (
      <BaseCollapsible.Panel hiddenUntilFound data-slot="show-more-panel">
        <div data-slot="show-more-content">{bySize ? children : items.slice(visible)}</div>
      </BaseCollapsible.Panel>
    ) : null;
  return (
    <BaseCollapsible.Root
      {...props}
      data-slot="show-more"
      data-unit={unit}
      data-rich={rich ? '' : undefined}
      open={expanded}
      onOpenChange={(next) => {
        if (!next && trigger.current?.contains(document.activeElement)) {
          closeAt.current = trigger.current.getBoundingClientRect().top;
        }
        setExpanded(next);
      }}
    >
      <div {...preview} data-slot="show-more-preview" id={rich ? richId : undefined}>
        {rich ? (
          <div ref={richContent} inert={!expanded} data-slot="show-more-content">
            {children}
          </div>
        ) : plain && typeof children === 'string' ? (
          <>
            {expanded && toggles ? null : children.slice(0, limit)}
            <span ref={sample} data-slot="show-more-measure" aria-hidden="true">
              {children}
            </span>
          </>
        ) : (
          items.slice(0, visible)
        )}
      </div>
      {plain ? panel : null}
      {button}
      {plain ? null : panel}
    </BaseCollapsible.Root>
  );
}
