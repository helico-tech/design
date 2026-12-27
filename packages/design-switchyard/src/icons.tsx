import { createIcons, type IconSet } from '@helico-tech/ui';

/** A slash, as in a path. Chevrons are for things that open. */
const slash = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
    <path d="M15 5 9 19" />
  </svg>
);

/** A lamp that is on: a filled shape, with its sign as a hole. */
const lamp = (path: string): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
    <path d={path} />
  </svg>
);

/** Work on its way: a ring that fills up. A lamp that is off is only the ring. */
const ring = (inside?: React.ReactNode, dashes?: string): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
    <circle cx={12} cy={12} r={8.8} strokeDasharray={dashes} />
    {inside}
  </svg>
);
const pie = (path: string): React.ReactElement => ring(<path d={path} fill="currentColor" stroke="none" />);

const disc = 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z';
const cross =
  'M8.5 7.1 12 10.6l3.5-3.5a1 1 0 0 1 1.4 1.4L13.4 12l3.5 3.5a1 1 0 0 1-1.4 1.4L12 13.4l-3.5 3.5a1 1 0 0 1-1.4-1.4l3.5-3.5-3.5-3.5a1 1 0 0 1 1.4-1.4Z';

/** Weight 2 on the 24 px grid is the default of the icons that apps bring, so both look the same in one row. */
export const switchyardIcons: IconSet = createIcons({
  strokeWidth: 2,
  overrides: {
    breadcrumbSeparator: slash,
    statusActive: pie('M12 6.4a5.6 5.6 0 0 1 0 11.2Z'),
    statusBacklog: ring(undefined, '0.1 4.508'),
    statusCancelled: lamp(disc + cross),
    statusDone: ring(<path d="m8.2 12.3 2.6 2.6 5-5.6" strokeLinejoin="round" />),
    // A diamond, as the sign beside a line that says stop.
    statusFailed: lamp(
      'M10.2 1.9a2.5 2.5 0 0 1 3.6 0l8.3 8.3a2.5 2.5 0 0 1 0 3.6l-8.3 8.3a2.5 2.5 0 0 1-3.6 0l-8.3-8.3a2.5 2.5 0 0 1 0-3.6ZM12 6.2c-.65 0-1.2.55-1.2 1.2v5.2a1.2 1.2 0 0 0 2.4 0V7.4c0-.65-.55-1.2-1.2-1.2Zm0 8.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
    ),
    statusLate: lamp(
      `${disc}M13.1 6.6v4.88l2.96 1.77a1.1 1.1 0 0 1-1.13 1.89l-3.5-2.1a1.1 1.1 0 0 1-.53-.94V6.6a1.1 1.1 0 0 1 2.2 0Z`,
    ),
    statusOff: ring(<path d="M8.5 12h7" />),
    statusOk: lamp(
      `${disc}M8.7 11.5l2 2 4.7-5.2a1.1 1.1 0 0 1 1.65 1.45l-5.5 6.1a1.1 1.1 0 0 1-1.6.05l-2.8-2.8a1.1 1.1 0 0 1 1.55-1.6Z`,
    ),
    statusReview: pie('M12 6.4a5.6 5.6 0 1 1-5.6 5.6H12Z'),
    statusTodo: ring(),
  },
});
