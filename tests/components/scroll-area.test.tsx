import { Button, ScrollArea, Select, Switch, Tag, Text, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settleSize, slot, slots } from '../support/render';

const long = <div style={{ height: 600, width: 600 }}>Long</div>;

describe.each(designs)('ScrollArea in $id', (design) => {
  test('the keyboard stops at a text that scrolls, and not twice where a button is', async () => {
    const screen = await renderAgainIn(
      design,
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea label="Log">{long}</ScrollArea>
      </div>,
    );
    await settleSize();
    const viewport = screen.getByRole('region', { name: 'Log' });
    await expect.element(viewport).toHaveAttribute('tabindex', '0');
    expect(slot('scroll-area').getBoundingClientRect().height).toBe(160);
    expect(slot('scroll-area-viewport').scrollHeight).toBeGreaterThan(160);
    await screen.rerender(
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea label="Log">
          {long}
          <Button>Send</Button>
        </ScrollArea>
      </div>,
    );
    await expect.element(viewport).toHaveAttribute('tabindex', '-1');
  });

  test('has a bar only for the way that it goes, and is no higher than what is in it', async () => {
    const screen = await renderAgainIn(
      design,
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea scrolls="both">{long}</ScrollArea>
      </div>,
    );
    await settleSize();
    expect(slots('scroll-area-bar').map((bar) => bar.dataset['orientation'])).toEqual(['vertical', 'horizontal']);
    await screen.rerender(
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea>
          <div style={{ height: 40 }}>Short</div>
        </ScrollArea>
      </div>,
    );
    await settleSize();
    expect(slots('scroll-area-bar')).toHaveLength(0);
    expect(slot('scroll-area').getBoundingClientRect().height).toBe(40);
  });

  test('the keyboard scrolls it, and its props arrive', async () => {
    const ref = React.createRef<HTMLDivElement>();
    await renderIn(
      design,
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea ref={ref} id="log" label="Log" className="mine">
          {long}
        </ScrollArea>
      </div>,
    );
    await settleSize();
    expect(ref.current).toBe(slot('scroll-area'));
    expect(ref.current!.matches('#log.mine')).toBe(true);
    await pressTab();
    expect(document.activeElement).toBe(slot('scroll-area-viewport'));
    await userEvent.keyboard('{End}');
    await expect.poll(() => slot('scroll-area-viewport').scrollTop).toBeGreaterThan(300);
  });

  test('from right to left its bar stands left, and a sideways one starts right', async () => {
    await renderIn(
      design,
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea scrolls="both" label="Log">
          {long}
        </ScrollArea>
      </div>,
      { direction: 'rtl' },
    );
    await settleSize();
    const box = slot('scroll-area').getBoundingClientRect();
    const [down, across] = slots('scroll-area-bar').map((bar) => bar.getBoundingClientRect());
    expect(down!.left).toBeCloseTo(box.left, 0);
    expect(down!.height).toBeCloseTo(box.height, 0);
    expect(across!.bottom).toBeCloseTo(box.bottom, 0);
    // A bar without a look has no height, but the thumb has its place: at the right, where the text starts.
    const thumb = slots('scroll-area-thumb')[1]!.getBoundingClientRect();
    expect(thumb.right).toBeGreaterThan(box.left + box.width / 2);
    expect(slot('scroll-area-viewport').scrollLeft).toBe(0);
  });

  test('long words break in a box that only goes down', async () => {
    await renderIn(
      design,
      <div style={{ height: 80, width: 160 }}>
        <ScrollArea label="Log">
          <Text>Fahrplanabweichungsbenachrichtigungseinstellungen für jede Überfahrt</Text>
        </ScrollArea>
      </div>,
    );
    await settleSize();
    expect(slot('scroll-area-viewport').scrollWidth).toBeLessThanOrEqual(161);
  });

  test.each<[name: string, control: React.ReactElement]>([
    [
      'a button',
      <button key="button" type="button" disabled>
        Send
      </button>,
    ],
    ['a field', <TextField key="field" aria-label="Name" disabled />],
    ['a switch', <Switch key="switch" aria-label="Follow" disabled />],
    ['a select', <Select key="select" aria-label="Port" items={[{ value: 'tij', label: 'Tij' }]} disabled />],
    [
      'a tag',
      <Tag key="tag" onRemove={() => undefined} disabled>
        Late
      </Tag>,
    ],
    ['a hidden field', <input key="hidden" type="hidden" name="ship" value="Tij" />],
    [
      'a button in a part that is inert',
      <div key="inert" inert>
        <button type="button">Send</button>
      </div>,
    ],
  ])('%s that cannot have the focus is no stop, so the box is one', async (_, control) => {
    await renderIn(
      design,
      <div style={{ height: 160, width: 300 }}>
        <ScrollArea label="Log">
          {long}
          {control}
        </ScrollArea>
      </div>,
    );
    await settleSize();
    await expect.poll(() => slot('scroll-area-viewport').tabIndex).toBe(0);
  });

  test('is a stop as soon as its only button is disabled, and no longer when it works again', async () => {
    const box = (disabled: boolean): React.ReactElement => (
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea label="Log">
          {long}
          <button type="button" disabled={disabled}>
            Send
          </button>
        </ScrollArea>
      </div>
    );
    const screen = await renderAgainIn(design, box(false));
    await settleSize();
    expect(slot('scroll-area-viewport').tabIndex).toBe(-1);
    await screen.rerender(box(true));
    await expect.poll(() => slot('scroll-area-viewport').tabIndex).toBe(0);
    await screen.rerender(box(false));
    await expect.poll(() => slot('scroll-area-viewport').tabIndex).toBe(-1);
  });

  test('an app hears that people scroll, and can scroll it itself', async () => {
    const viewportRef = React.createRef<HTMLDivElement>();
    const onScroll = vi.fn((event: React.UIEvent<HTMLDivElement>) => event.currentTarget.scrollTop);
    await renderIn(
      design,
      <div style={{ height: 160, width: 200 }}>
        <ScrollArea label="Log" viewportRef={viewportRef} onScroll={onScroll}>
          {long}
        </ScrollArea>
      </div>,
    );
    viewportRef.current!.scrollTo({ top: 120 });
    await expect.poll(() => onScroll.mock.results.at(-1)?.value).toBe(120);
    // It had the element before the app looked at it for the first time.
    expect(viewportRef.current).toBe(slot('scroll-area-viewport'));
  });

  test('the bar does not lie on the words', async () => {
    await renderIn(
      design,
      <div style={{ height: 80, width: 200 }}>
        <ScrollArea label="Log">
          <Text>{'The train from the south is late. '.repeat(20)}</Text>
        </ScrollArea>
      </div>,
    );
    await settleSize();
    if (!packagedDesigns.includes(design)) return;
    expect(slot('text').getBoundingClientRect().right).toBeLessThanOrEqual(
      slot('scroll-area-thumb').getBoundingClientRect().left + 0.5,
    );
  });
});
