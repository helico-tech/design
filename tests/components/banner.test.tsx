import { Banner, Button } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Banner in $id', (design) => {
  test('says what its colour means, and speaks up when it is a problem', async () => {
    const screen = await renderAgainIn(design, <Banner tone="danger" title="The terminal is closed" />);
    await expect.element(screen.getByRole('alert')).toHaveTextContent('Problem: The terminal is closed');
    await screen.rerender(<Banner tone="warning" title="The train is late" />);
    await expect.element(screen.getByRole('status')).toHaveTextContent('Warning: The train is late');
    await screen.rerender(<Banner tone="warning" title="The train is late" live={false} />);
    expect(slot('banner').getAttribute('role')).toBeNull();
    await screen.rerender(<Banner tone="neutral" title="A copy" />);
    expect(slots('banner-icon')).toHaveLength(0);
  });

  test('goes away with its cross', async () => {
    const onDismiss = vi.fn();
    const screen = await renderIn(design, <Banner title="Hello" onDismiss={onDismiss} />);
    await screen.getByRole('button', { name: 'Dismiss' }).click();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  test('has room for long words and buttons on a small phone', async () => {
    await renderIn(
      design,
      <div style={{ width: 280 }}>
        <Banner
          title="Fahrplanabweichungsbenachrichtigungseinstellungen"
          actions={<Button>Einstellungen ändern</Button>}
          onDismiss={() => undefined}
        >
          Drei Überfahrten sind betroffen.
        </Banner>
      </div>,
    );
    expect(slot('banner').scrollWidth).toBeLessThanOrEqual(slot('banner').clientWidth);
  });
});
