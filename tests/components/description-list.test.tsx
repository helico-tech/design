import { Button, DescriptionList, HoverCard, Link, RelativeTime } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('DescriptionList in $id', (design) => {
  test('0 is a value, nothing is a dash, and people hear what is struck', async () => {
    await renderIn(
      design,
      <DescriptionList
        items={[
          { label: 'Cars', value: 0 },
          { label: 'Notice', value: '' },
          { label: 'Departure', value: '17:40', struck: 'No longer valid' },
        ]}
      />,
    );
    expect(slots('description-list-value').map((value) => value.textContent)).toEqual([
      '0',
      '–No value',
      '17:40 No longer valid',
    ]);
  });

  test('a button in one row does not move its value away from the others', async () => {
    await renderIn(
      design,
      <DescriptionList
        items={[
          { label: 'Ship', value: 'Tij' },
          { label: 'Berth', value: '4', action: <Button size="sm">Change</Button> },
        ]}
      />,
    );
    const [ship, berth] = slots('description-list-value').map((value) => value.getBoundingClientRect().left);
    expect(berth).toBeCloseTo(ship!);
  });

  test('the words for screen readers do not make a page wider', async () => {
    await renderIn(
      design,
      <div style={{ overflowX: 'auto', width: 100 }}>
        <div style={{ marginInlineStart: 5000, width: 300 }}>
          <DescriptionList items={[{ label: 'Notice' }]} />
        </div>
      </div>,
    );
    expect(document.documentElement.scrollWidth).toBeLessThan(5000);
  });

  test.each(['rows', 'stacked', 'columns'] as const)('%s keep long words inside on a small phone', async (layout) => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <DescriptionList
          layout={layout}
          items={[
            {
              label: 'Fahrplanabweichungsbenachrichtigung',
              value: 'Fahrgastinformationsanlagensteuerung',
              action: <Button size="sm">Ändern</Button>,
            },
          ]}
        />
      </div>,
    );
    expect(slot('description-list').scrollWidth).toBeLessThanOrEqual(240);
  });

  test('is a list of names with values, also with a button in it', async () => {
    const ref = React.createRef<HTMLDListElement>();
    const screen = await renderIn(
      design,
      <DescriptionList
        ref={ref}
        id="facts"
        aria-label="Ship"
        items={[
          { label: 'Berth', value: '4', action: <Button size="sm">Change</Button> },
          { label: 'Berth', key: 'later', value: '7', tone: 'warning' },
          { label: 'Doors', value: false, tone: 'danger' },
        ]}
      />,
    );
    expect(ref.current).toBe(slot('description-list'));
    expect(ref.current!.matches('dl#facts[aria-label="Ship"]')).toBe(true);
    expect(screen.getByRole('term').elements()).toHaveLength(3);
    expect(slots('description-list-item').map(({ dataset }) => [dataset['tone'], 'empty' in dataset])).toEqual([
      ['neutral', false],
      ['warning', false],
      ['danger', true],
    ]);
    // Each name and value stand in a `div` of the list, and nothing else does.
    expect(new Set([...ref.current!.querySelectorAll('div > :is(dt, dd)')].map((part) => part.parentElement))).toEqual(
      new Set(slots('description-list-item')),
    );
  });

  test('each layout has its own place for the value, also from right to left', async () => {
    const items = [
      { label: 'Ship', value: 'Tij' },
      { label: 'Berth', value: '4', action: <Button size="sm">Change</Button> },
    ];
    const list = (layout?: 'columns' | 'rows' | 'stacked'): React.ReactElement => (
      <div style={{ width: 600 }}>
        <DescriptionList items={items} layout={layout} />
      </div>
    );
    const box = (name: string, index = 0): DOMRect => slots(`description-list-${name}`)[index]!.getBoundingClientRect();
    const screen = await renderAgainIn(design, list(), { direction: 'rtl' });
    expect(box('value').right).toBeLessThanOrEqual(box('label').left);
    expect(box('action').left).toBeLessThan(box('value', 1).left);
    await screen.rerender(list('stacked'));
    expect(box('value').top).toBeGreaterThanOrEqual(box('label').bottom - 1);
    expect(box('item', 1).top).toBeGreaterThanOrEqual(box('item').bottom - 1);
    await screen.rerender(list('columns'));
    expect(box('item', 1).top).toBeCloseTo(box('item').top, 0);
    expect(box('item', 1).right).toBeLessThanOrEqual(box('item').left + 1);
  });

  test('beside each other each value stays right below its label', async () => {
    await renderIn(
      design,
      <div style={{ width: 400 }}>
        <DescriptionList
          layout="columns"
          items={[
            { label: 'Ship', value: 'Tij' },
            { label: 'Fahrplanabweichungsbenachrichtigungseinstellungen', value: 'Für jede Überfahrt nach Kråkvik' },
          ]}
        />
      </div>,
    );
    const [label, value] = ['label', 'value'].map((part) =>
      slots(`description-list-${part}`)[0]!.getBoundingClientRect(),
    );
    const between = Number.parseFloat(getComputedStyle(slots('description-list-item')[0]!).rowGap) || 0;
    expect(value!.top - label!.bottom).toBeLessThanOrEqual(between + 1);
  });

  test('a button keeps its size beside a long value', async () => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <DescriptionList
          items={[
            { label: 'Hafen', value: 'Für jede Überfahrt nach Kråkvik', action: <Button size="sm">Ändern</Button> },
          ]}
        />
      </div>,
    );
    expect(slot('button-label').scrollWidth).toBeLessThanOrEqual(slot('button-label').clientWidth + 1);
    expect(slot('description-list-value').getBoundingClientRect().width).toBeGreaterThan(30);
  });

  test('says why there is nothing, when that is because it was struck', async () => {
    await renderIn(design, <DescriptionList items={[{ label: 'Berth', struck: 'Cancelled' }]} />);
    expect(slot('description-list-value').textContent).toMatch(/No value.*Cancelled/);
  });

  test('values begin below each other, and a button in one row takes no room from the others', async () => {
    await renderIn(
      design,
      <div style={{ width: 260 }}>
        <DescriptionList
          items={[
            { label: 'Ship', value: 'Noorderlicht' },
            { label: 'Home port', value: '4', action: <Button size="sm">Change</Button> },
            { label: 'Late', value: 'Waiting for the train from the south' },
          ]}
        />
      </div>,
    );
    const boxes = slots('description-list-value').map((value) => value.getBoundingClientRect());
    const [list] = slots('description-list').map((one) => one.getBoundingClientRect());
    expect(new Set(boxes.map(({ left }) => Math.round(left))).size).toBe(1);
    expect(boxes[0]!.right).toBeCloseTo(list!.right, 0);
    expect(boxes[1]!.right).toBeLessThanOrEqual(slot('description-list-action').getBoundingClientRect().left);
    // As wide as the longest name needs, and not a fixed part.
    expect(boxes[0]!.left - list!.left).toBeLessThan(260 * 0.4);
  });

  test('a long date goes on below in a narrow panel', async () => {
    await renderIn(
      design,
      <div style={{ width: 170 }}>
        <DescriptionList
          items={[
            {
              label: 'Last inspection',
              value: <RelativeTime date="2026-09-17T00:00:00Z" mode="date" format={{ dateStyle: 'full' }} />,
            },
          ]}
        />
      </div>,
      { locale: 'en-GB' },
    );
    expect(slot('relative-time').getBoundingClientRect().right).toBeLessThanOrEqual(
      slot('description-list').getBoundingClientRect().right + 1,
    );
  });

  test('does not break a short name in a panel that is only as wide as its words', async () => {
    await renderIn(
      design,
      <HoverCard trigger={<Link href="#sk112">SK 112</Link>} defaultOpen>
        <DescriptionList
          items={[
            { label: 'Passengers', value: '318' },
            { label: 'Ship', value: 'Tern' },
          ]}
        />
      </HoverCard>,
    );
    await expect.poll(() => slots('description-list-label').length).toBe(2);
    const [long, short] = slots('description-list-label').map((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getBoundingClientRect().height;
    });
    expect(long).toBeCloseTo(short!, 0);
  });
});
