import { Button, Skeleton, Text } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const words = 'Waiting for the train from the south. Coffee is free on deck 5.';

describe.each(designs)('Skeleton in $id', (design) => {
  test('is as large as what comes, and nobody hears or reaches it', async () => {
    const screen = await renderAgainIn(
      design,
      <div style={{ width: 200 }}>
        <Skeleton shape="block">
          <Text>{words}</Text>
          <Button>Send</Button>
        </Skeleton>
      </div>,
    );
    const { width, height } = slot('skeleton').getBoundingClientRect();
    await pressTab();
    expect(document.activeElement).toBe(document.body);
    expect(slot('skeleton').getAttribute('aria-hidden')).toBe('true');
    await screen.rerender(
      <div style={{ width: 200 }}>
        <span className="real" style={{ display: 'block', width: 'fit-content' }}>
          <Text>{words}</Text>
          <Button>Send</Button>
        </span>
      </div>,
    );
    const real = document.querySelector('.real')!.getBoundingClientRect();
    expect([real.width, real.height]).toEqual([width, height]);
  });

  test('a line is as high as a line of text around it', async () => {
    await renderIn(
      design,
      <div style={{ font: '16px/24px sans-serif', width: 200 }}>
        <Skeleton lines={3} />
      </div>,
    );
    expect(slot('skeleton').getBoundingClientRect().height).toBe(72);
    expect(slots('skeleton-line').at(-1)!.getBoundingClientRect().width).toBeLessThan(200);
  });

  test('a circle without content is a circle, as high as a line', async () => {
    await renderIn(
      design,
      <div style={{ font: '16px/24px sans-serif', width: 200 }}>
        <Skeleton shape="circle" lines={3} width="md" />
      </div>,
    );
    const { width, height } = slot('skeleton').getBoundingClientRect();
    expect([width, height]).toEqual([24, 24]);
  });

  test.each([
    ['lg', 150],
    ['md', 100],
    ['sm', 50],
  ] as const)('the width %s is a part of its place', async (width, pixels) => {
    await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Skeleton width={width} />
      </div>,
    );
    expect(slot('skeleton').getBoundingClientRect().width).toBe(pixels);
  });
});
