import { Highlight, Text } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { commands, server } from 'vitest/browser';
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

  test('marks letters that are written in another way, and nothing without words', async () => {
    const all = async (text: string, query?: string): Promise<(string | null)[]> => {
      const screen = await renderIn(design, <Highlight text={text} query={query} />);
      const found = marks();
      await screen.unmount();
      return found;
    };
    expect(await all('Lange Straße 4', 'strasse')).toEqual(['Straße']);
    expect(await all('Lange Straße 4', 'STRAS')).toEqual(['Straß']);
    expect(await all('Meridiaan', '  ')).toEqual([]);
    expect(await all('Meridiaan')).toEqual([]);
    // One of the words is not there, so it was not found by them.
    expect(await all('Meridiaan', 'meri storm')).toEqual([]);
    // What people type is text and no pattern.
    expect(await all('Berth 1 (north)', '(')).toEqual(['(']);
    expect(await all('Berth 1 (north)', '.*')).toEqual([]);
  });

  // WebKit reports the mode and paints the normal colours.
  test.skipIf(server.browser === 'webkit')('marks with the colours of the system when people chose those', async () => {
    await commands.emulateMedia({ forcedColors: 'active' });
    await renderIn(design, <Highlight text={name} query="krak" />);
    const mark = getComputedStyle(slot('highlight-mark'));
    const around = getComputedStyle(slot('highlight'));
    // Without an alpha: people see it.
    expect(mark.backgroundColor).toMatch(/^rgb\(/);
    expect([mark.backgroundColor, mark.color]).not.toEqual([around.backgroundColor, around.color]);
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
