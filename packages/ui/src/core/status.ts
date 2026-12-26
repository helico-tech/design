/** The value lists of the axis `tone` in the specs of everything that has a status. */
export type StatusTone = 'danger' | 'neutral' | 'warning';

/** For something in a list that can be late, wrong or cancelled. The same two props in every component that has them. */
export interface StatusProps {
  /** Only colour. Say the same in the words, the badge or `struck`, for people who do not see it. */
  tone?: StatusTone;
  /** Strikes the name through and says why, for example "Cancelled". Screen readers hear the reason after the name. */
  struck?: string;
}
