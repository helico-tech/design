import * as React from 'react';

/** The states that a pointer or the keyboard makes, forced with `data-look`. */
export const looks = ['rest', 'hover', 'active', 'focus'] as const;
export type Look = (typeof looks)[number];

/** Value for `data-look`. A control at rest has no attribute, as in an app. */
export const lookOf = (column: string): string | undefined =>
  (looks as readonly string[]).includes(column) && column !== 'rest' ? column : undefined;

export interface MatrixProps<Row extends string, Column extends string> {
  title: string;
  /** What to look at, when that is not obvious. */
  note?: string;
  rows: readonly Row[];
  columns: readonly Column[];
  children: (row: Row, column: Column) => React.ReactNode;
}

/** A table of one component: variants down, states across. */
export function Matrix<Row extends string, Column extends string>({
  title,
  note,
  rows,
  columns,
  children,
}: MatrixProps<Row, Column>): React.ReactElement {
  return (
    <Panel title={title} note={note}>
      <table className="kit-matrix">
        <thead>
          <tr>
            <td aria-hidden="true" />
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {columns.map((column) => (
                <td key={column} data-cell={`${row}/${column}`}>
                  {children(row, column)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

export interface PanelProps {
  title: string;
  note?: string;
  children: React.ReactNode;
}

export function Panel({ title, note, children }: PanelProps): React.ReactElement {
  const id = React.useId();
  return (
    <section className="kit-panel" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {note ? <p>{note}</p> : null}
      <div className="kit-panel-body">{children}</div>
    </section>
  );
}

export interface SpecimenProps {
  /** Width in pixels. Without it the component takes the width that it wants. */
  width?: 160 | 200 | 240 | 320 | 480 | 720;
  /** Of the text in it. A design that breaks words asks the browser for the rules of the language. */
  lang?: string;
  /** Height in pixels, for a component that fills its parent. */
  height?: 160 | 420;
  children: React.ReactNode;
}

/** A component at a fixed width, to see how it wraps and cuts text. */
export function Specimen({ width, height, lang, children }: SpecimenProps): React.ReactElement {
  return (
    <div className="kit-specimen" data-width={width} data-height={height} lang={lang}>
      {children}
    </div>
  );
}

export interface ForceLookProps {
  /**
   * One of `looks`, or `dragging`, `loading` or `complete`, which are there only for a moment. `before`, `after` and `inside`
   * are the target of something that people drag, with the side where it lands.
   */
  look: string;
  /** The `data-slot`s inside `children` that get the look, separated by a space as in `class`. */
  slot: string;
  /** Which one of them gets it, counted from 0. A pointer is never on all options at once. */
  only?: number;
  children: React.ReactNode;
}

/** `data-look` for a part that has no prop for it. */
export function ForceLook({ look, slot, only, children }: ForceLookProps): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const selector = slot.split(' ').map((name) => `[data-slot='${name}']`);
    const isState = ['complete', 'dragging', 'loading'].includes(look);
    const isTarget = ['after', 'before', 'inside'].includes(look);
    const value = isState || isTarget ? '' : lookOf(look);
    if (value === undefined) return;
    const attribute = isTarget ? 'data-target' : isState ? `data-${look}` : 'data-look';
    let parts: Element[] = [];
    const clear = (part: Element): void => {
      if (part.getAttribute(attribute) === value) part.removeAttribute(attribute);
      if (isTarget && part.getAttribute('data-edge') === look) part.removeAttribute('data-edge');
    };
    const force = (): void => {
      const all = [...root.querySelectorAll(selector.join(', '))];
      const next = only === undefined ? all : all.slice(only, only + 1);
      for (const part of parts) if (!next.includes(part)) clear(part);
      parts = next;
      for (const part of parts) {
        if (part.getAttribute(attribute) !== value) part.setAttribute(attribute, value);
        if (isTarget && part.getAttribute('data-edge') !== look) part.setAttribute('data-edge', look);
      }
    };
    force();
    // A scroll bar comes only when the browser has measured that there is something to scroll.
    // And a component takes its own state away, as a picture does when it is there.
    const observer = new MutationObserver(() => {
      force();
      observer.takeRecords();
    });
    // Not `data-look`: tests take it away to see the difference.
    observer.observe(root, { childList: true, subtree: true, ...(isState ? { attributeFilter: [attribute] } : {}) });
    return () => {
      observer.disconnect();
      parts.forEach(clear);
    };
  }, [look, slot, only]);
  return (
    <div className="kit-contents" ref={ref}>
      {children}
    </div>
  );
}
