import { createIcons, type IconSet } from '@helico-tech/ui';

const draw = (d: string, extra?: React.ReactNode): React.ReactNode => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="square">
    <path d={d} />
    {extra}
  </svg>
);

/** Square ends and corners. CSS sets the caps of the shared glyphs, see `design-root.css`. */
export const rulingpenIcons: IconSet = createIcons({
  strokeWidth: 1.75,
  overrides: {
    breadcrumbSeparator: draw('M15 5 9 19'),
    // The revision triangle of a drawing is for what is wrong. What wants a look has the pencil of the corrector.
    danger: draw('M12 3.5 22 20.5H2ZM12 10v4.5M12 17.4v.1'),
    warning: draw('M4 20l1-4.5L16.5 4 20 7.5 8.5 19ZM14 6.5l3.5 3.5M13 20.5h7.5'),
    // A small cut surface, as in a box that is partly on.
    checkMixed: draw('M7 7h10v10H7ZM7 12l5-5M7 17 17 7M12 17l5-5'),
    clear: draw('m7 7 10 10M17 7 7 17'),
    inspector: draw('M3.5 4.5h17v15h-17ZM15 4.5v15M17.6 8.5h.4M17.6 12h.4'),
    sidebar: draw('M3.5 4.5h17v15h-17ZM9 4.5v15M6 8.5h.4M6 12h.4'),
    more: draw('M4.5 11h2v2h-2ZM11 11h2v2h-2ZM17.5 11h2v2h-2Z'),
    overflow: draw('M4.5 11h2v2h-2ZM11 11h2v2h-2ZM17.5 11h2v2h-2Z'),
    // A circle still being drawn: three quarters done.
    spinner: draw('M12 3.5a8.5 8.5 0 1 1-8.5 8.5M12 12h.01'),
  },
});
