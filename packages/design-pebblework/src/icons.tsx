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

/** A filled shape. The sign in it is a hole, so it has the colour of whatever the icon lies on. */
const filled = (path: string): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
    <path d={path} />
  </svg>
);
const disc = 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z';
const exclamation =
  'M12 6.75c-.7 0-1.25.55-1.25 1.25v4.5a1.25 1.25 0 0 0 2.5 0V8c0-.7-.55-1.25-1.25-1.25Zm0 8a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Z';
/** The soft shapes of `design-root.css`, on the grid of the icons. */
const threeLobes =
  'M21.4 12.6L21.7 14.3L21.6 16.1L21 17.8L19.9 19.2L18.4 20.2L16.7 20.7L15 20.9L13.5 20.9L12 20.9L10.5 20.9L9 20.9L7.3 20.7L5.6 20.2L4.1 19.2L3 17.8L2.4 16.1L2.3 14.3L2.6 12.6L3.3 11.1L4 9.7L4.8 8.4L5.5 7.2L6.3 5.8L7.3 4.5L8.6 3.3L10.2 2.5L12 2.2L13.8 2.5L15.4 3.3L16.7 4.5L17.7 5.8L18.5 7.2L19.2 8.4L20 9.7L20.7 11.1Z';
const fourLobes =
  'M21.3 12L21.4 13.7L21.6 15.5L21.4 17.4L20.7 19.3L19.3 20.7L17.4 21.4L15.5 21.6L13.7 21.4L12 21.3L10.3 21.4L8.5 21.6L6.6 21.4L4.7 20.7L3.3 19.3L2.6 17.4L2.4 15.5L2.6 13.7L2.7 12L2.6 10.3L2.4 8.5L2.6 6.6L3.3 4.7L4.7 3.3L6.6 2.6L8.5 2.4L10.3 2.6L12 2.7L13.7 2.6L15.5 2.4L17.4 2.6L19.3 3.3L20.7 4.7L21.4 6.6L21.6 8.5L21.4 10.3Z';
const sixLobes =
  'M23 12L22.4 13.8L21.1 15.3L20 16.6L19.4 18.2L18.8 20.1L17.5 21.5L15.6 21.9L13.7 21.6L12 21.3L10.3 21.6L8.4 21.9L6.5 21.5L5.2 20.1L4.6 18.2L4 16.6L2.9 15.3L1.6 13.8L1 12L1.6 10.2L2.9 8.7L4 7.4L4.6 5.8L5.2 3.9L6.5 2.5L8.4 2.1L10.3 2.4L12 2.7L13.7 2.4L15.6 2.1L17.5 2.5L18.8 3.9L19.4 5.8L20 7.4L21.1 8.7L22.4 10.2Z';

/**
 * Round ends, and lines as thick as those of the icons that apps bring. `design-root.css` sets the real weight for both.
 * The rest comes from `ui`, so a new icon name needs no change here.
 */
export const pebbleworkIcons: IconSet = createIcons({
  strokeWidth: 2,
  overrides: {
    back: line('M20 12H4m6.5-6.5L4 12l6.5 6.5'),
    clear: line('M17.5 6.5 6.5 17.5m0-11 11 11'),
    danger: filled(fourLobes + exclamation),
    forward: line('M4 12h16m-6.5-6.5L20 12l-6.5 6.5'),
    info: filled(
      `${sixLobes}M12 6.55a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Zm0 4c-.7 0-1.25.55-1.25 1.25V16a1.25 1.25 0 0 0 2.5 0v-4.2c0-.7-.55-1.25-1.25-1.25Z`,
    ),
    success: filled(
      `${disc}M8.65 11.55l2 2 4.75-5.35a1.2 1.2 0 0 1 1.8 1.6l-5.6 6.3a1.2 1.2 0 0 1-1.75.05l-2.9-2.9a1.2 1.2 0 0 1 1.7-1.7Z`,
    ),
    warning: filled(threeLobes + exclamation),
    // These lie on a stone that says good, look, wrong or busy by its shape. So they need no circle of their own.
    statusActive: filled('M7.5 5.3c0-1.6 1.7-2.5 3-1.7l9 6.7c1.1.8 1.1 2.6 0 3.4l-9 6.7c-1.3.8-3-.1-3-1.7Z'),
    statusBacklog: line('M12 5h.01M17 7h.01M19 12h.01M17 17h.01M12 19h.01M7 17h.01M5 12h.01M7 7h.01'),
    statusCancelled: line('M17.5 6.5 6.5 17.5m0-11 11 11'),
    statusFailed: line('M12 4.5v9m0 6h.01'),
    statusLate: filled(
      `${disc}M13.2 6.8v4.72l2.61 1.55a1.2 1.2 0 0 1-1.22 2.06l-3.2-1.9A1.2 1.2 0 0 1 10.8 12.2V6.8a1.2 1.2 0 0 1 2.4 0Z`,
    ),
    statusOff: line('M6 12h12'),
    statusOk: line('m5.5 12.5 4.3 4.3 8.7-9.6'),
    statusReview: line('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5-1.8v3.6m-1.8-1.8h3.6'),
    statusTodo: line('M12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z'),
  },
});
