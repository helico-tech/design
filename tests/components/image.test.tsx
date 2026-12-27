import { Image } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>')}`;
const size = { width: 1600, height: 900 };
const height = (): number => Math.round(slot('image-frame').getBoundingClientRect().height);
const inWidth = (child: React.ReactElement): React.ReactElement => <div style={{ inlineSize: 320 }}>{child}</div>;

describe.each(designs)('Image in $id', (design) => {
  test('has its place before it is there, and keeps it when it does not come', async () => {
    const onLoad = vi.fn();
    const screen = await renderIn(design, inWidth(<Image src={picture} alt="A ferry" onLoad={onLoad} {...size} />));
    const wanted = height();
    expect(Math.abs(wanted - 180)).toBeLessThanOrEqual(2);
    await expect.poll(() => onLoad.mock.calls.length).toBe(1);
    expect(slot('image').hasAttribute('data-loading')).toBe(false);
    await expect.element(screen.getByRole('img', { name: 'A ferry' })).toBeVisible();
    await screen.unmount();

    await renderIn(design, inWidth(<Image src="data:image/png,broken" alt="A ferry" {...size} />));
    await expect.poll(() => slot('image').hasAttribute('data-empty')).toBe(true);
    expect(height()).toBe(wanted);
    expect(slot('image-fallback').textContent).toBe('A ferry');
    takeConsoleMessages();
  });

  test('is a figure with its words when it has some, and shows when there is none', async () => {
    const screen = await renderIn(design, inWidth(<Image src={null} alt="" caption="Off Skarholm" {...size} />));
    await expect.element(screen.getByRole('figure').getByText('Off Skarholm')).toBeVisible();
    expect(slots('image-picture')).toHaveLength(0);
    expect(slot('image-fallback').textContent).toBe('This picture could not be loaded');
  });
});
