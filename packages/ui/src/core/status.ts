import type { UiStrings } from '../design/strings';
import type { IconName } from '../icons/icon-names';

/*
 * Every sign of a status in the library comes from here: `Badge`, `StatusIcon`, `Banner`, `Meter`, and the rows of a list
 * or a table. A colour never stands alone. It comes with a glyph for the eye and a word for people who hear the page.
 */

/** The value lists of the axis `tone` in the specs of everything that has a status. */
export type StatusTone = 'danger' | 'neutral' | 'warning';

/** For something in a list that can be late, wrong or cancelled. The same two props in every component that has them. */
export interface StatusProps {
  /** Only colour. Say the same in the words, the badge or `struck`, for people who do not see it. */
  tone?: StatusTone;
  /** Strikes the name through and says why, for example "Cancelled". Screen readers hear the reason after the name. */
  struck?: string;
}

/** What a mark or a message is about. `neutral` says nothing about good or bad. */
export type Tone = 'danger' | 'info' | 'neutral' | 'success' | 'warning';

export interface Sign {
  icon: IconName;
  /** The key in `UiStrings` of the word that people hear when the app gives none. */
  word: keyof UiStrings;
}

/** `neutral` has no sign, because there is nothing to say. */
export const toneSigns: Readonly<Record<Exclude<Tone, 'neutral'>, Sign>> = {
  danger: { icon: 'danger', word: 'toneDanger' },
  info: { icon: 'info', word: 'toneInfo' },
  success: { icon: 'success', word: 'toneSuccess' },
  warning: { icon: 'warning', word: 'toneWarning' },
};

/**
 * Two kinds in one list, because a design draws them as one family. The state of a piece of work: `backlog`, `todo`,
 * `active`, `review`, `done`, `cancelled`. The level of something that runs: `ok`, `late`, `failed`, `off`.
 */
export type Status = 'active' | 'backlog' | 'cancelled' | 'done' | 'failed' | 'late' | 'off' | 'ok' | 'review' | 'todo';

export const statusSigns: Readonly<Record<Status, Sign & { tone: Tone }>> = {
  active: { icon: 'statusActive', word: 'statusActive', tone: 'info' },
  backlog: { icon: 'statusBacklog', word: 'statusBacklog', tone: 'neutral' },
  cancelled: { icon: 'statusCancelled', word: 'statusCancelled', tone: 'neutral' },
  done: { icon: 'statusDone', word: 'statusDone', tone: 'neutral' },
  failed: { icon: 'statusFailed', word: 'statusFailed', tone: 'danger' },
  late: { icon: 'statusLate', word: 'statusLate', tone: 'warning' },
  off: { icon: 'statusOff', word: 'statusOff', tone: 'neutral' },
  ok: { icon: 'statusOk', word: 'statusOk', tone: 'success' },
  review: { icon: 'statusReview', word: 'statusReview', tone: 'info' },
  todo: { icon: 'statusTodo', word: 'statusTodo', tone: 'neutral' },
};
