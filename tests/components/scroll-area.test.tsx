import { Button, ScrollArea } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, settleSize, slot, slots } from '../support/render';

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
});
