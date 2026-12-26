import { createIcons, type IconSet } from '@helico-tech/ui';

const line = (path: string): React.ReactElement => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={path} />
  </svg>
);

/** The sign is a hole, so it has the colour of whatever the icon lies on. */
const danger = (
  <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
    <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 4.75c-.7 0-1.25.55-1.25 1.25v4.5a1.25 1.25 0 0 0 2.5 0V8c0-.7-.55-1.25-1.25-1.25Zm0 8a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Z" />
  </svg>
);

/**
 * Round ends, and lines as thick as those of the icons that apps bring. `design-root.css` sets the real weight for both.
 * The rest comes from `ui`, so a new icon name needs no change here.
 */
export const pebbleworkIcons: IconSet = createIcons({
  strokeWidth: 2,
  overrides: {
    back: line('M20 12H4m6.5-6.5L4 12l6.5 6.5'),
    clear: line('M17.5 6.5 6.5 17.5m0-11 11 11'),
    danger,
    forward: line('M4 12h16m-6.5-6.5L20 12l-6.5 6.5'),
  },
});
