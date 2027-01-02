import { only, Text } from '@helico-tech/ui';
import { CollectionGrid, List } from '@helico-tech/ui/list';
import { DataTable } from '@helico-tech/ui/table';
import { Tree } from '@helico-tech/ui/tree';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

/*
 * On a chosen line the ground can be the accent. What the app puts in it reads only the public tokens, so a design gives those
 * the colours of that ground. A design that colours only its own words leaves black letters on blue.
 */
interface File {
  id: string;
  name: string;
}
const files: File[] = [
  { id: 'a', name: 'Quay plan' },
  { id: 'b', name: 'Crane' },
];
const getKey = ({ id }: File): string => id;
const getName = ({ name }: File): string => name;
const name = ({ name: words }: File): React.ReactElement => <Text variant="label">{words}</Text>;
const fact = (
  <Text variant="label" tone="secondary">
    4 kB
  </Text>
);
const shared = { label: 'Files', getKey, selectionMode: 'multiple', defaultSelection: only('a') } as const;
const grid = (layout: 'icons' | 'tiles'): React.ReactElement => (
  <CollectionGrid
    {...shared}
    items={files}
    getName={getName}
    layout={layout}
    renderItem={(file) => ({
      media: '',
      // Both in the title: in a design only that can lie on the colour.
      title: (
        <>
          {name(file)} {fact}
        </>
      ),
    })}
  />
);
const lists = {
  List: <List {...shared} items={files} renderItem={(file) => ({ title: name(file), description: fact })} />,
  Tree: (
    <Tree
      {...shared}
      items={files}
      getName={getName}
      getChildren={() => null}
      renderItem={(file) => ({ title: name(file), meta: fact })}
    />
  ),
  DataTable: (
    <DataTable
      label="Files"
      rows={files}
      getRowId={getKey}
      columns={[
        { id: 'name', header: 'Name', cell: name },
        { id: 'size', header: 'Size', cell: () => fact },
      ]}
      selectable
      defaultSelection={only('a')}
    />
  ),
  'CollectionGrid of icons': grid('icons'),
  'CollectionGrid of tiles': grid('tiles'),
};
const colorOf = (element: Element): string => getComputedStyle(element).color;

describe.each(designs.filter(({ id }) => id !== 'plain'))('a chosen line in $id', (design) => {
  test.each(Object.entries(lists))('of a %s gives the text of the app its colour', async (_, list) => {
    await renderIn(design, list);
    const row = document.querySelector<HTMLElement>('[aria-selected="true"]')!;
    const [words, size] = [...row.querySelectorAll('[data-slot="text"]')] as [Element, Element];
    for (const hasFocus of [false, true]) {
      if (hasFocus) row.focus();
      const around = colorOf(words.parentElement!);
      expect(colorOf(words), hasFocus ? 'with the focus' : 'without the focus').toBe(around);
      // On the accent a fact is as light as the name. Elsewhere it can be softer.
      const plain = [...document.querySelectorAll('[aria-selected="false"] [data-slot="text"]')].map(colorOf);
      if (around !== plain[0]) expect(colorOf(size)).not.toBe(plain[1]);
    }
  });
});
