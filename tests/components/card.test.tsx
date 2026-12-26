import { Button, Card } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('Card in $id', (design) => {
  test('is a group with the name of its title', async () => {
    const screen = await renderIn(design, <Card title="Tij">In service</Card>);
    await expect.element(screen.getByRole('group', { name: 'Tij' })).toBeVisible();
    await expect.element(screen.getByRole('heading', { level: 2, name: 'Tij' })).toBeVisible();
  });

  test('is one button as a whole, and the controls in it keep working', async () => {
    const [onClick, onCall] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <div style={{ width: 300 }}>
        <Card title="Tij" onClick={onClick} selected footer={<Button onClick={onCall}>Call</Button>}>
          <p>In service</p>
        </Card>
      </div>,
    );
    const { left, top, width, height } = screen.getByText('In service').element().getBoundingClientRect();
    (document.elementFromPoint(left + width / 2, top + height / 2) as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'Call' }).click();
    expect(onCall).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
    await expect.element(screen.getByRole('button', { name: 'Tij' })).toHaveAttribute('aria-current', 'true');
    expect(slot('card').dataset['selected']).toBe('');
  });
});
