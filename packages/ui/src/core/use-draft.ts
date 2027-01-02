import * as React from 'react';

interface Held<Draft> {
  draft: Draft;
  /** The value that the draft makes. */
  stands: string | null;
  /** The value that it was made from. */
  was: string | null;
}

/**
 * What people are still busy with, while the app holds the value: a date without its year. The draft ends when the app comes
 * with another value. An app that does not take `null` keeps the one it had, and people still go on with their draft.
 */
export function useDraft<Draft>(
  value: string | null,
): [
  draft: Draft | null,
  hold: (draft: Draft, stands: string | null) => void,
  forget: () => void,
  stands: string | null,
] {
  const [held, setHeld] = React.useState<Held<Draft> | null>(null);
  // The app took it. From now on another value, also the one before, is news of the app.
  if (held && held.was !== held.stands && value === held.stands) setHeld({ ...held, was: held.stands });
  // And a third value is news at once. The draft does not come back with the value that it was made from.
  if (held && value !== held.stands && value !== held.was) setHeld(null);
  const isNow = held !== null && (value === held.stands || value === held.was);
  return [
    isNow ? held.draft : null,
    (draft, stands) => setHeld({ draft, stands, was: value }),
    () => setHeld(null),
    isNow ? held.stands : value,
  ];
}
