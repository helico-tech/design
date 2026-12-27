import type { TreeMove } from '@helico-tech/ui/tree';
import type { Mailbox } from './mail';

/** Every mailbox in it, itself too, with the names of those around it. */
export function allBoxes(
  boxes: readonly Mailbox[],
  around: readonly string[] = [],
): { box: Mailbox; path: string[] }[] {
  return boxes.flatMap((box) => {
    const path = [...around, box.name];
    return [{ box, path }, ...allBoxes(box.children ?? [], path)];
  });
}

const without = (boxes: readonly Mailbox[], id: string): readonly Mailbox[] =>
  boxes.flatMap((box) => (box.id === id ? [] : [{ ...box, children: without(box.children ?? [], id) }]));

export function moveBox(boxes: readonly Mailbox[], { item, parent, index }: TreeMove<Mailbox>): readonly Mailbox[] {
  const place = (among: readonly Mailbox[], id: string | undefined): readonly Mailbox[] =>
    id === parent?.id
      ? [...among.slice(0, index), item, ...among.slice(index)]
      : among.map((box) => ({ ...box, children: place(box.children ?? [], box.id) }));
  return place(without(boxes, item.id), undefined);
}
