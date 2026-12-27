import { Button, Card, Item, ItemGroup, Prose, Text } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle, slot } from '../support/render';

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
        {/* With a measure of its design the text would never be as wide as these tables. */}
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

  test('leaves the stops of the app alone, and finds what comes later', async () => {
    const wide = `<pre>${'tide '.repeat(100)}</pre>`;
    const example = (html: string): React.ReactElement => (
      <div style={{ inlineSize: 300 }}>
        <Prose dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    );
    const screen = await renderAgainIn(design, example(wide.replace('<pre>', '<pre tabindex="-1">')));
    await settle();
    expect(slot('prose').querySelector('pre')!.getAttribute('tabindex')).toBe('-1');
    await screen.rerender(example(`<p>Later</p>${wide}`));
    await expect.poll(() => slot('prose').querySelector('pre')!.getAttribute('tabindex')).toBe('0');
    // And what somebody else puts in, such as a script that draws a table.
    slot('prose').insertAdjacentHTML('beforeend', wide);
    await expect.poll(() => slot('prose').querySelectorAll('pre')[1]!.getAttribute('tabindex')).toBe('0');
  });

  test.each(['ltr', 'rtl'] as const)('says where a wide table and long code go on: %s', async (direction) => {
    const cells = Array.from({ length: 30 }, () => '<td>Veldhaven</td>').join('');
    const html = `<table><tbody><tr>${cells}</tr></tbody></table><pre>${'tide '.repeat(100)}</pre><pre>tide</pre>`;
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <Prose dangerouslySetInnerHTML={{ __html: html }} />
      </div>,
      { direction },
    );
    const parts = [...slot('prose').querySelectorAll<HTMLElement>('table, pre')];
    const ends = (): string[] =>
      parts.map((part) => ['start', 'end'].filter((end) => part.hasAttribute(`data-overflow-${end}`)).join(' '));
    await expect.poll(ends).toEqual(['end', 'end', '']);
    for (const part of parts) part.scrollLeft = getComputedStyle(part).direction === 'rtl' ? -100 : 100;
    await expect.poll(ends).toEqual(['start end', 'start end', '']);
    for (const part of parts) part.scrollLeft = getComputedStyle(part).direction === 'rtl' ? -99_999 : 99_999;
    await expect.poll(ends).toEqual(['start', 'start', '']);
    // Each design says it with more than nothing.
    if (packagedDesigns.includes(design)) expect(getComputedStyle(parts[0]!).maskImage).not.toBe('none');
  });

  test('shows the whole name of a wide table on a phone', async () => {
    await page.viewport(320, 640);
    const cells = Array.from({ length: 12 }, () => '<td>Veldhaven</td>').join('');
    const name = 'Crossings per week and per harbour, from the first timetable of the company until the last';
    await renderIn(
      design,
      <Prose
        dangerouslySetInnerHTML={{
          __html: `<table><caption>${name}</caption><tbody><tr>${cells}</tr></tbody></table>`,
        }}
      />,
    );
    const table = slot('prose').querySelector('table')!;
    expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
    const range = document.createRange();
    range.selectNodeContents(table.caption!);
    const isIn = (): boolean => {
      const { left, right } = range.getBoundingClientRect();
      return left >= -1 && right <= 321;
    };
    expect(isIn()).toBe(true);
    // It stays when people look at the last column.
    table.scrollLeft = 99_999;
    await settle();
    expect(isIn()).toBe(true);
    await expect.element(page.getByRole('table', { name })).toBeVisible();
  });

  test('keeps everything that a server may send inside a phone', async () => {
    await page.viewport(320, 640);
    const word = 'Donaudampfschifffahrtsgesellschaftskapitänsmütze';
    const html = `
      <h1>${word}</h1><h2>${word}</h2><p><kbd>${word}</kbd> <code>${word}</code></p>
      <p><input size="80" value="Name"> <select><option>${word}</option></select> <button>${word}</button></p>
      <p><textarea cols="80">Text</textarea></p><canvas width="900" height="60"></canvas>
      <math display="block"><mi>${'x</mi><mo>+</mo><mi>'.repeat(60)}y</mi></math>
      <dl><dt>${word}</dt><dd>${word}</dd></dl><ul><li>${word}</li></ul>`;
    // With the room that a page has beside its text, as wide as here in every app.
    await renderIn(
      design,
      <div style={{ paddingInline: 16 }}>
        <Prose dangerouslySetInnerHTML={{ __html: html }} />
      </div>,
    );
    const out = [
      ...slot('prose').querySelectorAll<HTMLElement>(
        'h1, h2, p, kbd, code, input, select, button, textarea, canvas, math, dl, ul',
      ),
    ]
      .filter((part) => part.getBoundingClientRect().right > 304 + 6)
      .map((part) => part.tagName);
    expect(out).toEqual([]);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});
