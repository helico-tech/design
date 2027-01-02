import { ColorField, Field } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('ColorField in $id', (design) => {
  test('keeps bad input with a reason, then submits the corrected colour and resets', async () => {
    const sent = vi.fn();
    const screen = await renderIn(
      design,
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent(new FormData(event.currentTarget).get('paint'));
        }}
      >
        <Field label="Paint" name="paint">
          <ColorField defaultValue="#f00" />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    const input = screen.getByRole('textbox', { name: 'Paint' });
    await input.fill('not a colour');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('not a colour');
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
    expect(document.querySelector('form')?.checkValidity()).toBe(false);
    expect(sent).not.toHaveBeenCalled();
    await input.fill('rgb(0 128 0)');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('#008000');
    expect(sent.mock.calls).toEqual([['#008000']]);
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.element(input).toHaveValue('#ff0000');
  });

  test('chooses in the popup and Escape gives focus back to its trigger', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <ColorField
        aria-label="Paint"
        defaultValue="#fff"
        onValueChange={onValueChange}
        swatches={[{ value: '#f00', label: 'Red' }]}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Choose a colour' });
    await trigger.click();
    await screen.getByRole('radio', { name: 'Red' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith('#ff0000');
    await expect.element(screen.getByRole('textbox', { name: 'Paint' })).toHaveValue('#ff0000');
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger).toHaveFocus();
  });
});
