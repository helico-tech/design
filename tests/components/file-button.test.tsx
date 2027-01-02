import { FileButton } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

describe.each(designs)('FileButton in $id', (design) => {
  test('opens by keyboard, restores a cancelled selection, and sends a repeated choice in a form', async () => {
    const onFiles = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <FileButton name="file" onFiles={onFiles}>
          Choose
        </FileButton>
      </form>,
    );
    const input = slot('file-button-input') as HTMLInputElement;
    expect(input.offsetParent).toBe(slot('file-button'));
    // Without the chooser of the browser, which a test cannot close.
    const open = vi.fn((event: Event) => event.preventDefault());
    input.addEventListener('click', open);
    const file = new File(['report'], 'report.txt', { type: 'text/plain' });
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Choose' })).toHaveFocus();
    const choose = async (): Promise<void> => {
      await userEvent.keyboard(' ');
      expect(input.files?.length).toBe(0);
      const selection = new DataTransfer();
      selection.items.add(file);
      input.files = selection.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    await choose();
    await choose();
    expect(onFiles.mock.calls).toEqual([[[file]], [[file]]]);
    await userEvent.keyboard(' ');
    input.dispatchEvent(new Event('cancel', { bubbles: true }));
    expect(open).toHaveBeenCalledTimes(3);
    expect(new FormData(input.form!).get('file')).toBe(file);
    input.form!.reset();
    expect(input.files?.length).toBe(0);
  });
});
