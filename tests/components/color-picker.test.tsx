import { ColorPicker } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot } from '../support/render';

describe.each(designs)('ColorPicker in $id', (design) => {
  test('converts typed colours to the asked format and resets the submitted value', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <ColorPicker name="paint" defaultValue="#f00" alpha onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    const input = screen.getByRole('textbox', { name: 'Colour value' });
    await input.fill('hsl(120deg 100% 50% / 50%)');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('#00ff0080');
    expect(onValueChange).toHaveBeenLastCalledWith('#00ff0080');
    expect(new FormData(document.querySelector('form')!).get('paint')).toBe('#00ff0080');
    await input.fill('red-ish');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('red-ish');
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.element(input).toHaveValue('#ff0000');
  });

  test('uses pointer coordinates and ignores an eyedropper answer for an older value', async () => {
    let answer!: (result: { sRGBHex: string }) => void;
    const eye = new Promise<{ sRGBHex: string }>((resolve) => {
      answer = resolve;
    });
    vi.stubGlobal(
      'EyeDropper',
      class {
        open(): typeof eye {
          return eye;
        }
      },
    );
    try {
      const onValueChange = vi.fn();
      const screen = await renderAgainIn(design, <ColorPicker value="#fff" onValueChange={onValueChange} />);
      const area = slot('color-area');
      const box = area.getBoundingClientRect();
      await userEvent.click(area, { position: { x: box.width / 2, y: box.height / 2 } });
      expect(onValueChange).toHaveBeenLastCalledWith('#804040');
      onValueChange.mockClear();

      await screen.getByRole('button', { name: 'Pick a colour from the screen' }).click();
      await screen.rerender(<ColorPicker value="#456abc" onValueChange={(next) => onValueChange(next)} />);
      answer({ sRGBHex: '#998877' });
      await settle();
      expect(onValueChange).not.toHaveBeenCalled();
      await expect.element(screen.getByRole('textbox', { name: 'Colour value' })).toHaveValue('#456abc');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('uses the keyboard sliders as an alternative to pointing in the colour area', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <ColorPicker defaultValue="#fff" onValueChange={onValueChange} />);
    const brightness = screen.getByRole('slider', { name: 'Brightness' });
    (brightness.element() as HTMLElement).focus();
    await userEvent.keyboard('{Home}');
    expect(onValueChange).toHaveBeenLastCalledWith('#000000');
    await expect.element(brightness).toHaveAttribute('aria-valuetext', '0%');
  });
});
