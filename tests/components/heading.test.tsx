import { Heading } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Heading in $id', (design) => {
  test('its size does not change its level', async () => {
    const screen = await renderIn(
      design,
      <Heading level={3} size="display">
        Winter
      </Heading>,
    );
    await expect.element(screen.getByRole('heading', { level: 3, name: 'Winter' })).toBeVisible();
    expect(slot('heading').dataset['size']).toBe('display');
  });

  test('is a link to itself when it has a place in the address', async () => {
    const screen = await renderAgainIn(
      design,
      <Heading id="winter" anchor>
        Winter
      </Heading>,
    );
    await expect.element(screen.getByRole('link', { name: 'Winter' })).toHaveAttribute('href', '#winter');
    await screen.rerender(<Heading anchor>Winter</Heading>);
    expect(slots('heading-anchor')).toHaveLength(0);
  });

  test('its size follows its level until somebody chooses one', async () => {
    await renderIn(
      design,
      ([1, 2, 3, 4, 5, 6] as const).map((level) => (
        <Heading key={level} level={level}>
          Winter
        </Heading>
      )),
    );
    expect(slots('heading').map((heading) => `${heading.tagName} ${heading.dataset['size']}`)).toEqual([
      'H1 lg',
      'H2 md',
      'H3 sm',
      'H4 sm',
      'H5 sm',
      'H6 sm',
    ]);
  });

  test('gives on what an app adds, breaks long words and lets the keyboard to its link', async () => {
    const ref = React.createRef<HTMLHeadingElement>();
    await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Heading ref={ref} id="storm" anchor size="xl" aria-describedby="hint" className="mine">
          Fahrplanabweichungsbenachrichtigungseinstellungen
        </Heading>
      </div>,
    );
    expect(ref.current).toBe(slot('heading'));
    expect(ref.current!.matches('#storm.mine[aria-describedby="hint"]')).toBe(true);
    expect(ref.current!.scrollWidth).toBeLessThanOrEqual(201);
    await pressTab();
    expect(document.activeElement).toBe(slot('heading-anchor'));
  });

  test('a link to it leaves room for a bar that stays', async () => {
    await renderIn(
      design,
      <div style={{ '--ui-sticky-offset': '60px' } as React.CSSProperties}>
        <Heading id="storm">Storm</Heading>
        <div style={{ height: 3000 }} />
      </div>,
    );
    expect(Number.parseFloat(getComputedStyle(slot('heading')).scrollMarginBlockStart)).toBeGreaterThanOrEqual(60);
  });
});
