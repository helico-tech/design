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
    // A solid disc with the cross cut out.
    clear: glyph(
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21ZM8.5 7 12 10.5 15.5 7 17 8.5 13.5 12l3.5 3.5-1.5 1.5-3.5-3.5L8.5 17 7 15.5l3.5-3.5L7 8.5Z"
      />,
    ),
    inspector: glyph(
      <>
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="M15 4v16" />
      </>,
    ),
    // The two arrows at the end of a toolbar with too little room.
    more: glyph(<path d="m5 5 7 7-7 7m8-14 7 7-7 7" />),
    // Up and down: the list opens over the button, so it can go both ways.
    selectArrow: glyph(<path d="M5 6.25 8 3.25l3 3m-6 3.5 3 3 3-3" />, 16, 1.5),
    sidebar: glyph(
      <>
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="M9 4v16" />
      </>,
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
