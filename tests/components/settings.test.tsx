import { cupertino, cupertinoFaithful } from '@helico-tech/design-cupertino';
import { DesignProvider } from '@helico-tech/ui';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { cdp, commands, server } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { packagedDesigns } from '../support/designs';

/** Settings together: what a person needs wins from what an app chooses. */

const color = (name: string): string => getComputedStyle(document.querySelector(`.${name}`)!).backgroundColor;
const swatch = (name: string, token: string): React.ReactElement => (
  <div className={name} style={{ background: `var(--ui-color-${token})` }} />
);

// Only Chromium can say that a finger points.
describe.runIf(server.browser === 'chromium')('With a finger', () => {
  const touch = (enabled: boolean): Promise<unknown> => cdp().send('Emulation.setTouchEmulationEnabled', { enabled });
  const isTouch = (): boolean => matchMedia('(pointer: coarse)').matches;
  beforeEach(async () => {
    await touch(true);
    await expect.poll(isTouch).toBe(true);
  });
  afterEach(async () => {
    await touch(false);
    await expect.poll(isTouch).toBe(false);
  });

  test.each(packagedDesigns)('compact and relaxed controls and rows have the size for it in $id', async (design) => {
    const sizes = ['control-xs', 'control-sm', 'control-md', 'control-lg', 'row', 'target-size'];
    await render(
      (['regular', 'compact', 'relaxed'] as const).map((density) => (
        <DesignProvider key={density} design={design} density={density} className={density}>
          {sizes.map((size) => (
            <div key={size} className="size" style={{ height: `var(--ui-${size})` }} />
          ))}
        </DesignProvider>
      )),
    );
    const heights = (scope: string): number[] =>
      [...document.querySelectorAll(`.${scope} > .size`)].map((element) => element.getBoundingClientRect().height);
    const regular = heights('regular');
    expect(regular.at(-1)).toBeGreaterThanOrEqual(44);
    expect(heights('compact')).toEqual(regular);
    expect(heights('relaxed')).toEqual(regular);
  });

  test.each(packagedDesigns)('no accent keeps its hover colour after a tap in $id', async (design) => {
    await render(
      <DesignProvider design={design}>
        {swatch('rest', 'accent')}
        {swatch('hover', 'accent-hover')}
        <DesignProvider accent="teal">
          {swatch('local-rest', 'accent')}
          {swatch('local-hover', 'accent-hover')}
        </DesignProvider>
      </DesignProvider>,
    );
    expect(color('hover')).toBe(color('rest'));
    expect(color('local-hover')).toBe(color('local-rest'));
    expect(color('local-rest')).not.toBe(color('rest'));
    await touch(false);
    await expect.poll(() => color('local-hover')).not.toBe(color('local-rest'));
  });
});

test('more contrast wins from the exact native colours of Cupertino', async () => {
  await render(
    <>
      <DesignProvider design={cupertino}>{swatch('normal', 'text-secondary')}</DesignProvider>
      <DesignProvider design={cupertinoFaithful}>{swatch('faithful', 'text-secondary')}</DesignProvider>
    </>,
  );
  expect(color('faithful')).not.toBe(color('normal'));
  await commands.emulateMedia({ contrast: 'more' });
  await expect.poll(() => color('faithful')).toBe(color('normal'));
});
