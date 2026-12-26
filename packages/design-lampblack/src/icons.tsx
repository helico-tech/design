import { createIcons, type IconSet } from '@helico-tech/ui';

/**
 * Drawn for this design at 14 px, on the 24 px grid of the icons that apps bring: 1 px is 1.714 units. Straight lines
 * lie in the middle of a pixel, so that they stay sharp. The CSS sets one line weight for these and for app icons.
 */
function glyph(children: React.ReactNode, strokeWidth = 2): React.ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const cross = glyph(<path d="m6.86 6.86 10.28 10.28m0-10.28L6.86 17.14" />);
const down = glyph(<path d="m7.28 9.86 4.72 4.71 4.72-4.71" />);

/** A frame with a short bar inside, at the side of the pane that it opens. */
const pane = (bar: string): React.ReactNode =>
  glyph(
    <>
      <rect x="2.57" y="4.29" width="18.86" height="15.42" rx="4" />
      <path d={bar} />
    </>,
  );

export const lampblackIcons: IconSet = createIcons({
  strokeWidth: 2,
  overrides: {
    // Arrows, because the angle already means "one level deeper" in the same bar.
    back: glyph(<path d="M19.71 12H4.29m6-6-6 6 6 6" />),
    forward: glyph(<path d="M4.29 12h15.42m-6-6 6 6-6 6" />),
    breadcrumbSeparator: glyph(<path d="m10.29 7.28 4.71 4.72-4.71 4.72" />, 1.75),
    check: glyph(<path d="m5.14 12.86 4.29 4.28 9.43-10.28" />),
    clear: cross,
    close: cross,
    danger: glyph(
      <>
        <circle cx="12" cy="12" r="9.43" />
        <path d="M12 7.71v4.72M12 16.2v.02" />
      </>,
    ),
    disclosure: glyph(<path d="m10.29 8.14 3.86 3.86-3.86 3.86" />),
    inspector: pane('M16.29 9v6'),
    menu: glyph(<path d="M3.43 6.86h17.14M3.43 12h17.14M3.43 17.14h17.14" />),
    more: glyph(
      <g fill="currentColor" stroke="none">
        <circle cx="5.14" cy="12" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="18.86" cy="12" r="1.8" />
      </g>,
    ),
    scrollDown: down,
    scrollUp: glyph(<path d="m7.28 14.14 4.72-4.71 4.72 4.71" />),
    search: glyph(
      <>
        <circle cx="10.71" cy="10.71" r="7.29" />
        <path d="m16.29 16.29 4.28 4.28" />
      </>,
    ),
    selectArrow: down,
    sidebar: pane('M7.71 9v6'),
    // Three quarters of a circle.
    spinner: glyph(<path d="M12 3.43A8.57 8.57 0 1 1 3.43 12" />),
  },
});
