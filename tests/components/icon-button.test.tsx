import { IconButton } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

const cross = <svg viewBox="0 0 24 24" />;

function Toggle(): React.ReactElement {
  const [pressed, setPressed] = React.useState(false);
  return <IconButton label="Bold" icon={cross} pressed={pressed} onClick={() => setPressed(!pressed)} />;
}

describe.each(designs)('IconButton in $id', (design) => {
  test('has a name, and shows it with the keys on focus', async () => {
    const screen = await renderIn(design, <IconButton label="Search" shortcut="⌘F" icon={cross} />);
    const button = screen.getByRole('button', { name: 'Search' });
    await pressTab();
    await expect.element(button).toHaveFocus();
    await expect.poll(() => slot('tooltip').textContent).toBe('Search⌘F');
    // The tooltip has the same words as the name, so it is not read a second time.
    await expect.element(button).not.toHaveAttribute('aria-description');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.querySelector('[data-slot="tooltip"]')).toBeNull();
    await expect.element(button).toHaveFocus();
  });

  test('says whether a toggle is on', async () => {
    const screen = await renderIn(design, <Toggle />);
    const button = screen.getByRole('button', { name: 'Bold' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    await button.click();
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    expect(slot('icon-button').dataset['pressed']).toBe('');
  });

  test('does nothing while disabled or loading', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <IconButton label="Off" icon={cross} disabled onClick={onClick} />
        <IconButton label="Busy" icon={cross} loading onClick={onClick} />
      </>,
    );
    await screen.getByRole('button', { name: 'Off' }).click({ force: true });
    await screen.getByRole('button', { name: 'Busy' }).click({ force: true });
    expect(onClick).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('button', { name: 'Busy' })).toHaveAttribute('aria-busy', 'true');
  });
});
