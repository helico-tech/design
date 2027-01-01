import type { ColumnState } from '@helico-tech/ui/table';

/**
 * The columns of a table as short text for the address: `name*.status.balance_180`. They stand in their order, with the size
 * that people gave them, and a star at the last one that stays in view. A star alone at the start: none stays.
 */
export function columnsToText({ order = [], hidden = [], frozen, sizes = {} }: ColumnState): string {
  const shown = order
    .filter((id) => !hidden.includes(id))
    .map((id) => `${id}${sizes[id] === undefined ? '' : `_${sizes[id]}`}${id === frozen ? '*' : ''}`);
  return [...(frozen === null ? ['*'] : []), ...shown].join('.');
}

/** `ids` are all columns there are. One that shows again after it was hidden stands at the end. */
export function textToColumns(text: string, ids: readonly string[]): ColumnState {
  const sizes: Record<string, number> = {};
  const shown: string[] = [];
  let frozen: string | null | undefined;
  for (const part of text.split('.')) {
    if (part === '*') frozen = null;
    const [, id = '', size, star] = /^(\w+?)(?:_(\d+))?(\*)?$/.exec(part) ?? [];
    if (!ids.includes(id) || shown.includes(id)) continue;
    shown.push(id);
    if (size !== undefined) sizes[id] = Number(size);
    if (star) frozen = id;
  }
  const hidden = ids.filter((id) => !shown.includes(id));
  return { order: [...shown, ...hidden], hidden, sizes, ...(frozen === undefined ? {} : { frozen }) };
}
