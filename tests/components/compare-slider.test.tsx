import { CompareSlider } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';
import { harbourBefore, harbourAfter } from '../../apps/showcase/src/data/file-demo';

describe.each(designs)('CompareSlider in $id', (design) => {
  test('has both descriptions, changes by keyboard and resets in a form', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <CompareSlider
          name="reveal"
          before={harbourBefore}
          after={harbourAfter}
          defaultValue={30}
          onValueChange={onValueChange}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    await expect.element(screen.getByRole('img', { name: harbourBefore.alt })).toBeVisible();
    await expect.element(screen.getByRole('img', { name: harbourAfter.alt })).toBeVisible();
    const slider = screen.getByRole('slider');
    await pressTab();
    await expect.element(slider).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(onValueChange).toHaveBeenLastCalledWith(100);
    expect(new FormData(document.querySelector('form')!).get('reveal')).toBe('100');
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.element(slider).toHaveAttribute('aria-valuenow', '30');
  });

  test('reveals more of the second image when pressed further along the track', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <div style={{ width: 360 }}>
        <CompareSlider before={harbourBefore} after={harbourAfter} onValueChange={onValueChange} />
      </div>,
    );
    await userEvent.click(slot('compare-control'), { position: { x: 90, y: 40 } });
    expect(onValueChange).toHaveBeenLastCalledWith(25);
    expect(slot('compare-slider').style.getPropertyValue('--ui-compare-reveal')).toBe('0.25');
  });

  test('moves toward the reading start with ArrowRight in RTL', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <CompareSlider before={harbourBefore} after={harbourAfter} value={50} onValueChange={onValueChange} />,
      { direction: 'rtl' },
    );
    (screen.getByRole('slider').element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith(49);
    await expect.element(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
  });
});
