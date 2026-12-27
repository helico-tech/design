import { CopyButton } from '@helico-tech/ui';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(designs)('CopyButton in $id', (design) => {
  test('copies, says so and is ready again', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const screen = await renderIn(design, <CopyButton value={() => 'SK112'} label="Copy the number" showLabel />);
    await screen.getByRole('button', { name: 'Copy the number' }).click();
    expect(write).toHaveBeenCalledWith('SK112');
    await expect.element(screen.getByRole('status')).toHaveTextContent('Copied');
    // The name stays: a screen reader would say a new one on top of the message.
    await expect.element(screen.getByRole('button', { name: 'Copy the number' })).toHaveFocus();
    expect(slot('copy-button').hasAttribute('data-complete')).toBe(true);
    await expect.poll(() => slot('copy-button').hasAttribute('data-complete'), { timeout: 4000 }).toBe(false);
  });

  test('says it when the browser refuses', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('No'));
    const screen = await renderIn(design, <CopyButton value="SK112" />);
    await screen.getByRole('button', { name: 'Copy' }).click();
    await expect.element(screen.getByRole('status')).toHaveTextContent('Could not copy');
    expect(slot('copy-button').hasAttribute('data-complete')).toBe(false);
  });
});
