import { Banner, Button } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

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

  test('the buttons go below the words, and the icon and the cross stay beside the title', async () => {
    const banner = (width: number): React.ReactElement => (
      <div style={{ width }}>
        <Banner title="Sturm auf See" actions={<Button>Zeigen</Button>} onDismiss={() => undefined}>
          Drei Überfahrten nach Kråkvik sind betroffen.
        </Banner>
      </div>
    );
    const screen = await renderAgainIn(design, banner(800));
    const box = (name: string): DOMRect => slot(name).getBoundingClientRect();
    expect(box('banner-actions').left).toBeGreaterThanOrEqual(box('banner-content').right);
    await screen.rerender(banner(240));
    expect(box('banner-actions').top).toBeGreaterThanOrEqual(box('banner-content').bottom);
    expect(box('banner-content').left).toBeGreaterThanOrEqual(box('banner-icon').right);
    expect(box('banner-dismiss').left).toBeGreaterThanOrEqual(box('banner-content').right);
    for (const name of ['banner-icon', 'banner-dismiss']) {
      expect(box(name).top).toBeLessThan(box('banner-title').bottom);
    }
  });

  test('stays until the app takes it away, and its controls come in the order of reading', async () => {
    const onDismiss = vi.fn();
    const screen = await renderIn(
      design,
      <Banner title="Hello" actions={<Button>Show</Button>} onDismiss={onDismiss} placement="page" />,
    );
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Show' })).toHaveFocus();
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Dismiss' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(slot('banner').dataset['placement']).toBe('page');
  });

  test('a glyph of the app takes the place of ours, and the word of the tone stays', async () => {
    const screen = await renderAgainIn(
      design,
      <Banner tone="warning" title="Ice" icon={<svg data-testid="own" />} role="note" />,
      { strings: { toneWarning: 'Achtung' } },
    );
    expect(slot('banner-icon').querySelector('[data-testid="own"]')).not.toBeNull();
    expect(slot('banner-icon').querySelector('[data-icon]')).toBeNull();
    await expect.element(screen.getByRole('note')).toHaveTextContent('Achtung: Ice');
    // Else its colour would be the only sign.
    await screen.rerender(<Banner tone="warning" title="Ice" icon={null} />);
    expect(slot('banner-icon').querySelector('[data-icon="warning"]')).not.toBeNull();
  });
});
