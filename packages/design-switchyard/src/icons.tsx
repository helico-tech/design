import { createIcons, type IconSet } from '@helico-tech/ui';

/** A slash, as in a path. Chevrons are for things that open. */
const slash = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
    <path d="M15 5 9 19" />
  </svg>
);

/** Weight 2 on the 24 px grid is the default of the icons that apps bring, so both look the same in one row. */
export const switchyardIcons: IconSet = createIcons({ strokeWidth: 2, overrides: { breadcrumbSeparator: slash } });
