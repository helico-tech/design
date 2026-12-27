import { createIcons, type IconSet } from '@helico-tech/ui';

function glyph(children: React.ReactNode, size = 24, strokeWidth = 1.75): React.ReactNode {
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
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

/** A solid shape with the sign cut out of it, so that the ground shows through, also in a chosen row. */
function solid(sign: string, shape = 'M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z'): React.ReactNode {
  return glyph(<path fill="currentColor" stroke="none" fillRule="evenodd" d={shape + sign} />);
}

const signs = {
  check: 'M7.95 11.25 10.71 14.01 16.13 7.32 18 8.83 10.89 17.59 6.25 12.95Z',
  clock: 'M13.05 5.83V11.81L16.46 13.9 15.37 15.69 10.95 12.99V5.83Z',
  cross: 'M8.5 7 12 10.5 15.5 7 17 8.5 13.5 12l3.5 3.5-1.5 1.5-3.5-3.5L8.5 17 7 15.5l3.5-3.5L7 8.5Z',
  dots: 'M7.2 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8ZM12 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8ZM16.8 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
  exclamation: 'M10.9 6h2.2l-.3 7.4h-1.6ZM12 15.2a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Z',
  info: 'M12 6.1a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7ZM10.9 10.5h2.2V18h-2.2Z',
};
/** For the marks that have only a line. As large as the solid ones. */
const ring = <circle cx="12" cy="12" r="9.5" />;

const spokes = [0, 1, 2, 3, 4, 5, 6, 7];

/** Our own drawings on the same grid as the shared set. None is traced from SF Symbols, which may not be shipped. */
export const icons: IconSet = createIcons({
  strokeWidth: 1.75,
  overrides: {
    back: glyph(<path d="M16 3 7.5 12l8.5 9" />),
    forward: glyph(<path d="m8 3 8.5 9L8 21" />),
    // The two halves of a stepper: closer to each other than the arrows of a list.
    decrease: glyph(<path d="m5 6.5 3 3 3-3" />, 16, 1.5),
    increase: glyph(<path d="m5 9.5 3-3 3 3" />, 16, 1.5),
    check: glyph(<path d="m5 13.5 4.5 5.5L19 5" />, 24, 2.75),
    checkMixed: glyph(<path d="M5 12h14" />, 24, 2.75),
    clear: solid(signs.cross),
    danger: solid(signs.exclamation),
    info: solid(signs.info),
    inspector: glyph(
      <>
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="M15 4v16" />
      </>,
    ),
    // The two arrows at the end of a toolbar with too little room.
    overflow: glyph(<path d="m5 5 7 7-7 7m8-14 7 7-7 7" />),
    // Up and down: the list opens over the button, so it can go both ways.
    selectArrow: glyph(<path d="M5 6.25 8 3.25l3 3m-6 3.5 3 3 3-3" />, 16, 1.5),
    sidebar: glyph(
      <>
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="M9 4v16" />
      </>,
    ),
    // Bare angles, as in the head of a list.
    sort: glyph(<path d="m6 9.5 6-6 6 6M6 14.5l6 6 6-6" />, 24, 3),
    sortAscending: glyph(<path d="m3.5 16.5 8.5-9 8.5 9" />, 24, 3.25),
    sortDescending: glyph(<path d="m3.5 7.5 8.5 9 8.5-9" />, 24, 3.25),
    // What needs a look is solid. What waits or is over has only a line.
    statusActive: solid('M9.4 7.2v9.6l7.8-4.8Z'),
    statusBacklog: glyph(<circle cx="12" cy="12" r="9.5" strokeDasharray="2.6 3.37" />, 24, 2),
    statusCancelled: glyph(
      <>
        {ring}
        <path d="m5.4 5.4 13.2 13.2" />
      </>,
      24,
      2,
    ),
    statusDone: glyph(<path d="m4 13 5.5 6L20 5.5" />, 24, 2.75),
    statusFailed: solid(signs.cross),
    statusLate: solid(signs.clock),
    statusOff: glyph(
      <>
        {ring}
        <path d="M7.75 12h8.5" />
      </>,
      24,
      2,
    ),
    statusOk: solid(signs.check),
    statusReview: solid(signs.dots),
    statusTodo: glyph(ring, 24, 2),
    success: solid(signs.check),
    warning: solid(
      'M11 8.6h2l-.25 6h-1.5ZM12 16.1a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z',
      'M9.9 3.1a2.4 2.4 0 0 1 4.2 0l8.2 15a2.4 2.4 0 0 1-2.1 3.6H3.8a2.4 2.4 0 0 1-2.1-3.6Z',
    ),
    spinner: glyph(
      spokes.map((spoke) => (
        <path key={spoke} d="M12 2.5v5" opacity={0.25 + spoke * 0.1} transform={`rotate(${spoke * 45} 12 12)`} />
      )),
      24,
      2.5,
    ),
  },
});
