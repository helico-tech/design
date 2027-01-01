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

/** A ring that fills up from the top: the state of a piece of work. */
const state = (part: string | null, lineDash?: string): React.ReactNode =>
  glyph(
    <>
      <circle cx="12" cy="12" r="9.43" strokeDasharray={lineDash} />
      {part ? <path d={part} fill="currentColor" stroke="none" /> : null}
    </>,
  );
/** The ring is full: a disc with the sign cut out of it, so that the ground shows through. */
const full = (sign: string): React.ReactNode =>
  glyph(
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d={`M12 1.57a10.43 10.43 0 1 0 0 20.86 10.43 10.43 0 0 0 0-20.86Z${sign}`}
    />,
  );
/** An open ring with a line in it: the level of something that runs. */
const level = (line: string): React.ReactNode =>
  glyph(
    <>
      <circle cx="12" cy="12" r="9.43" />
      <path d={line} />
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
    overflow: glyph(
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
    // Arrows as thin as the letters beside them.
    sort: glyph(<path d="m7.71 9 4.29-4.29L16.29 9m-8.58 6L12 19.29 16.29 15" />),
    sortAscending: glyph(<path d="M12 19.29V4.71m-5.14 5.15L12 4.71l5.14 5.15" />),
    sortDescending: glyph(<path d="M12 4.71v14.58m-5.14-5.15L12 19.29l5.14-5.15" />),
    statusActive: state('M12 6.4a5.6 5.6 0 0 1 0 11.2Z'),
    statusBacklog: state(null, '3.29 4.12'),
    statusCancelled: full('M6.55 15.89 15.89 6.55 17.45 8.11 8.11 17.45Z'),
    statusDone: full('M7.95 11.25 10.71 14.01 16.13 7.32 18 8.83 10.89 17.59 6.25 12.95Z'),
    statusFailed: full('M8.5 7 12 10.5 15.5 7 17 8.5 13.5 12l3.5 3.5-1.5 1.5-3.5-3.5L8.5 17 7 15.5l3.5-3.5L7 8.5Z'),
    statusLate: level('M12 6.86V12l3.43 2.14'),
    statusOff: level('M8.14 12h7.72'),
    statusOk: level('m7.71 12.43 3 3 5.58-6.43'),
    statusReview: state('M12 12V6.4a5.6 5.6 0 1 1-5.6 5.6Z'),
    statusTodo: state(null),
    // Three quarters of a circle.
    spinner: glyph(<path d="M12 3.43A8.57 8.57 0 1 1 3.43 12" />),
  },
});
