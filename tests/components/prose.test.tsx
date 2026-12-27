import { Button, Card, Item, ItemGroup, Prose, Text } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

/** What a design can change of an element, as one text. */
const looksOf = (root: Element): string[] =>
  [root, ...root.querySelectorAll('*')].map((element) => {
    const { color, font, margin, padding, border, background, listStyle, textDecoration } = getComputedStyle(element);
    return [element.tagName, color, font, margin, padding, border, background, listStyle, textDecoration].join(' | ');
  });

const card = (
  <Card>
    <ItemGroup title="Ships">
      <Item title="Meridiaan" description="Built in 2014" />
    </ItemGroup>
    <Text>Seven people</Text>
    <p>A plain line of the app, in a component.</p>
    <Button>Book</Button>
  </Card>
);

describe.each(designs)('Prose in $id', (design) => {
  test('leaves a component in it as it is outside', async () => {
    const outside = await renderIn(design, <div style={{ inlineSize: 400 }}>{card}</div>);
    const wanted = looksOf(slot('card'));
    await outside.unmount();
    await renderIn(
      design,
      <div style={{ inlineSize: 400 }}>
        <Prose measure="none">
          <h2>Before</h2>
          {card}
        </Prose>
      </div>,
    );
    expect(looksOf(slot('card'))).toEqual(wanted);
  });

  test('lets a wide table and long code scroll by themselves', async () => {
    const cells = Array.from({ length: 30 }, () => '<td>Veldhaven</td>').join('');
    const html = `<table><tbody><tr>${cells}</tr></tbody></table><pre><code>${'tide '.repeat(100)}</code></pre>`;
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <Prose dangerouslySetInnerHTML={{ __html: html }} />
      </div>,
    );
    const prose = slot('prose');
    expect(prose.getBoundingClientRect().width).toBeLessThanOrEqual(300);
    expect(prose.scrollWidth).toBeLessThanOrEqual(301);
    for (const name of ['table', 'pre']) {
      const wide = prose.querySelector(name)!;
      expect(wide.scrollWidth, name).toBeGreaterThan(wide.clientWidth);
    }
  });

  test('gives the keyboard a way to what scrolls, and only to that', async () => {
    const cells = (count: number, inside = 'Veldhaven'): string =>
      `<table><tbody><tr>${Array.from({ length: count }, () => `<td>${inside}</td>`).join('')}</tr></tbody></table>`;
    const html = `${cells(30)}${cells(1)}${cells(30, '<a href="#ship">Ship</a>')}<pre>${'tide '.repeat(100)}</pre>`;
    const around = (inlineSize: number): React.ReactElement => (
      <div style={{ inlineSize }}>
        {/* As wide as its place: with a measure the table never gets the room of a wide one. */}
        <Prose measure="none" dangerouslySetInnerHTML={{ __html: html }} />
        <Card>
          <pre style={{ overflow: 'auto' }}>{'tide '.repeat(100)}</pre>
        </Card>
      </div>
    );
    const screen = await renderIn(design, around(300));
    const stops = (): (string | null)[] =>
      [...slot('prose').querySelectorAll('table, pre')].map((part) => part.getAttribute('tabindex'));
    // Who can go to the links in it can also scroll it.
    await expect.poll(stops).toEqual(['0', null, null, '0']);
    await pressTab();
    expect(document.activeElement).toBe(slot('prose').querySelector('table'));
    slot('prose').parentElement!.style.inlineSize = '6000px';
    await expect.poll(stops).toEqual([null, null, null, null]);
    await screen.unmount();
  });

  test('keeps code from left to right, and a film inside the text', async () => {
    const html =
      '<p>اكتب <code>--port</code> و <kbd>F5</kbd></p><pre>tide</pre><iframe width="900" title="Film"></iframe>';
    await renderIn(
      design,
      <div style={{ inlineSize: 288 }}>
        <Prose dangerouslySetInnerHTML={{ __html: html }} />
      </div>,
      { direction: 'rtl' },
    );
    for (const name of ['code', 'kbd', 'pre'])
      expect(getComputedStyle(slot('prose').querySelector(name)!).direction, name).toBe('ltr');
    expect(slot('prose').querySelector('iframe')!.getBoundingClientRect().width).toBeLessThanOrEqual(288);
  });

  test('breaks a word that is longer than a phone is wide, and takes attributes', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <div style={{ inlineSize: 288 }}>
        <Prose ref={ref} id="story" className="mine" lang="de" size="lg" measure="none">
          <h2>Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz</h2>
        </Prose>
      </div>,
    );
    const prose = slot('prose');
    expect(ref).toHaveBeenCalledWith(prose);
    expect([prose.id, prose.className, prose.lang]).toEqual(['story', 'mine', 'de']);
    expect(prose.dataset).toMatchObject({ size: 'lg', measure: 'none' });
    expect(prose.scrollWidth).toBeLessThanOrEqual(prose.clientWidth + 1);
  });
});
