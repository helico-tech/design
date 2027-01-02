import { SwatchPicker } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn } from '../support/render';

const colors = [
  { value: '#789abc', label: 'Fog' },
  { value: '#543210', label: 'Clay' },
];

describe.each(designs)('SwatchPicker in $id', (design) => {
  test('has one tab stop, names each choice, sends it and resets to the first value', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <SwatchPicker
          aria-label="Paint"
          name="paint"
          colors={colors}
          allowNone
          defaultValue="#789abc"
          onValueChange={onValueChange}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    await pressTab();
    await expect.element(screen.getByRole('radio', { name: 'Fog' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('radio', { name: 'Clay' })).toBeChecked();
    expect(new FormData(document.querySelector('form')!).get('paint')).toBe('#543210');
    await screen.getByRole('radio', { name: 'No colour' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.element(screen.getByRole('radio', { name: 'Fog' })).toBeChecked();
  });

  test('asks the owner to change a controlled choice', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <SwatchPicker dir="rtl" aria-label="Paint" value="#543210" colors={colors} onValueChange={onValueChange} />,
    );
    await screen.getByRole('radio', { name: 'Fog' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith('#789abc');
    await expect.element(screen.getByRole('radio', { name: 'Clay' })).toBeChecked();
  });
});
