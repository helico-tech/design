import * as React from 'react';

/**
 * A question about each thing in a list, such as its key. Most apps write it inline, and then each step of the keys gives another
 * function. As long as the answers are the same this gives the old one, so that nobody makes 10,000 lines again. Not for a
 * tree: it asks only about `items`.
 */
export function useSameAnswers<Ask extends ((item: never) => unknown) | undefined>(
  items: readonly Parameters<NonNullable<Ask>>[0][],
  ask: Ask,
): Ask {
  const answersOf = (): readonly unknown[] => (ask ? items.map((item) => ask(item)) : []);
  const [known, setKnown] = React.useState(() => ({ items, ask, answers: answersOf() }));
  if (known.items === items && known.ask === ask) return ask;
  const answers = answersOf();
  const isSame =
    known.items === items && !known.ask === !ask && answers.every((answer, index) => answer === known.answers[index]);
  if (isSame) return known.ask;
  setKnown({ items, ask, answers });
  return ask;
}
