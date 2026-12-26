import { Tag, TagGroup } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

function Ports(): React.ReactElement {
  const [ports, setPorts] = React.useState(['Veldhaven', 'Sundholm', 'Kråkvik']);
  return (
    <TagGroup label="Ports">
      {ports.map((port) => (
        <Tag key={port} onRemove={() => setPorts((all) => all.filter((other) => other !== port))}>
          {port}
        </Tag>
      ))}
    </TagGroup>
  );
}

describe.each(designs)('Tag in $id', (design) => {
  test('the focus stays in the group while people remove tags', async () => {
    const screen = await renderIn(design, <Ports />);
    await screen.getByRole('button', { name: 'Remove Sundholm' }).click();
    await expect.element(screen.getByRole('button', { name: 'Remove Kråkvik' })).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect.element(screen.getByRole('button', { name: 'Remove Veldhaven' })).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    await expect.element(screen.getByRole('group', { name: 'Ports' })).toHaveFocus();
  });

  test('is a button that is on or off, and says so', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <Tag onClick={onClick} selected>
        Late
      </Tag>,
    );
    const button = screen.getByRole('button', { name: 'Late' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    await button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('a disabled tag does nothing', async () => {
    const onRemove = vi.fn();
    const screen = await renderIn(
      design,
      <Tag onRemove={onRemove} disabled>
        Late
      </Tag>,
    );
    await expect.element(screen.getByRole('button', { name: 'Remove Late' })).toBeDisabled();
    expect(slot('tag').dataset['disabled']).toBe('');
  });

  test('a colour becomes the colours of that category', async () => {
    await renderIn(design, <Tag color="teal">Coast</Tag>);
    const read = (name: string): string => getComputedStyle(slot('tag')).getPropertyValue(name);
    expect(read('--ui-category-text')).not.toBe('');
    expect(read('--ui-category-text')).toBe(read('--ui-color-teal-text'));
  });
});
