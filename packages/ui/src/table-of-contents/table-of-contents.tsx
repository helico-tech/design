'use client';

import * as React from 'react';
import { useDesign } from '../design/provider';

export interface ContentsItem {
  /** The target heading's ID, before URL encoding. */
  id: string;
  label: string;
  level?: 2 | 3 | 4 | 5 | 6;
}

export interface TableOfContentsProps extends Omit<React.ComponentProps<'nav'>, 'children' | 'content'> {
  /** Without items, discovers headings with IDs inside `content`, or inside the document's main. */
  items?: readonly ContentsItem[];
  /** A part of the article to watch, for discovery and active heading tracking. */
  content?: React.RefObject<HTMLElement | null>;
  /** Controlled reading position. By default follows scrolling. */
  activeId?: string;
  maxLevel?: ContentsItem['level'];
}

function track(article: HTMLElement | null, ids: readonly string[]): string | undefined {
  const headings = ids.flatMap((id) => {
    const node = document.getElementById(id);
    return node && (!article || article.contains(node)) && node.getClientRects().length ? [node] : [];
  });
  const first = headings[0];
  if (!first) return undefined;
  let scroller = first.parentElement;
  while (scroller && scroller !== document.body && !/auto|scroll|overlay/.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement;
  }
  const inWindow = !scroller || scroller === document.body;
  const scrollport = inWindow ? document.scrollingElement : scroller;
  if (
    scrollport &&
    scrollport.scrollTop > 0 &&
    scrollport.scrollTop + scrollport.clientHeight >= scrollport.scrollHeight - 2
  ) {
    return headings.at(-1)?.id;
  }
  const top = inWindow ? 0 : (scroller?.getBoundingClientRect().top ?? 0);
  return headings.findLast((heading) => heading.getBoundingClientRect().top <= top + 32)?.id ?? first.id;
}

export function TableOfContents({
  items,
  content,
  activeId,
  maxLevel = 3,
  'aria-label': label,
  ...props
}: TableOfContentsProps): React.ReactElement {
  const { strings } = useDesign();
  const [found, setFound] = React.useState<ContentsItem[]>([]);
  const [reading, setReading] = React.useState<string>();
  const article = React.useCallback(
    (): HTMLElement | null => (content ? content.current : document.querySelector('main')),
    [content],
  );
  const layout = React.useEffectEvent(() => {
    const root = article();
    const headings =
      items ??
      [...(root?.querySelectorAll('h2[id], h3[id], h4[id], h5[id], h6[id]') ?? [])].map((heading) => ({
        id: heading.id,
        label: heading.textContent ?? '',
        level: Number(heading.tagName.at(-1)) as ContentsItem['level'],
      }));
    const visible = headings.filter(({ level = 2 }) => level <= maxLevel);
    if (!items)
      setFound((previous) =>
        previous.length === visible.length &&
        previous.every((item, index) => {
          const next = visible[index];
          return item.id === next?.id && item.label === next.label && item.level === next.level;
        })
          ? previous
          : visible,
      );
    if (activeId === undefined)
      setReading(
        track(
          content ? root : null,
          visible.map(({ id }) => id),
        ),
      );
  });
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => layout());
    return () => cancelAnimationFrame(frame);
  }, [items, maxLevel, activeId, article]);
  React.useEffect(() => {
    let frame = 0;
    const refresh = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => layout());
    };
    const observer = new MutationObserver(refresh);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['id', 'hidden', 'open'],
    });
    const size = new ResizeObserver(refresh);
    size.observe(article() ?? document.body);
    document.addEventListener('scroll', refresh, true);
    window.addEventListener('resize', refresh);
    window.addEventListener('hashchange', refresh);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      document.removeEventListener('scroll', refresh, true);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('hashchange', refresh);
    };
  }, [article]);

  return (
    <nav
      {...props}
      aria-label={label ?? (props['aria-labelledby'] ? undefined : strings.contents)}
      data-slot="table-of-contents"
    >
      <ol data-slot="table-of-contents-list" role="list">
        {(items ?? found)
          .filter(({ level = 2 }) => level <= maxLevel)
          .map(({ id, label: name, level = 2 }) => {
            const selected = id === (activeId ?? reading);
            return (
              <li key={id} data-slot="table-of-contents-item" data-level={level}>
                <a
                  data-slot="table-of-contents-link"
                  href={`#${encodeURIComponent(id)}`}
                  aria-current={selected ? 'location' : undefined}
                  data-selected={selected ? '' : undefined}
                >
                  {name}
                </a>
              </li>
            );
          })}
      </ol>
    </nav>
  );
}
