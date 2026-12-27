import { Highlight, Text } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const name = 'Kråkvik, the harbour behind the northern lighthouse';
const marks = (): (string | null)[] => slots('highlight-mark').map((mark) => mark.textContent);

describe.each(designs)('Highlight in $id', (design) => {
  test('marks the words, and the text stays whole', async () => {
    await renderIn(design, <Highlight text={name} query="KRAK harb" id="port" />);
    expect(marks()).toEqual(['Kråk', 'harb']);
    expect(slot('highlight').textContent).toBe(name);
    expect(slot('highlight').id).toBe('port');
  });

  test('takes the places of a server, also when they are wrong', async () => {
    const ranges = [
      [13, 20],
      [0, 3],
      [2, 7],
      [40, 900],
      [9, 9],
    ] as const;
    await renderIn(design, <Highlight text={name} ranges={ranges} />);
    expect(marks()).toEqual(['Krå', 'kvik', 'harbour', name.slice(40)]);
    expect(slot('highlight').textContent).toBe(name);
  });

  test('is cut off at the same place as without marks', async () => {
    const width = async (query: string): Promise<[number, number]> => {
      const screen = await renderIn(
        design,
        <div style={{ inlineSize: 200 }}>
          <Text truncate>
            <Highlight text={name} query={query} />
          </Text>
        </div>,
      );
      const text = slot('text');
      const sizes: [number, number] = [text.clientWidth, text.clientHeight];
      await screen.unmount();
      return sizes;
    };
    expect(await width('light')).toEqual(await width(''));
  });
});
