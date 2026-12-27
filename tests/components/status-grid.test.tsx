import { StatusGrid } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const cells = Array.from({ length: 12 }, (_, index) => ({
  id: String(index),
  label: `Engine ${index}`,
  status: index === 5 ? ('failed' as const) : ('ok' as const),
  detail: index === 5 ? 'since noon' : undefined,
}));

describe.each(designs)('StatusGrid in $id', (design) => {
  test('is one stop, and the arrows go through the blocks', async () => {
    const choose = vi.fn();
    await renderIn(
      design,
      <>
        <StatusGrid label="Engines" groups={[{ id: 'all', cells }]} selected="4" onSelect={choose} />
        <input aria-label="After" />
      </>,
    );
    await pressTab();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Engine 4, OK');
    const height = slot('status-grid').offsetHeight;
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Engine 5, Failed, since noon');
    expect(slot('status-grid-detail').textContent).toContain('Engine 5 · Failed · since noon');
    expect(slot('status-grid').offsetHeight).toBe(height);
    await userEvent.keyboard('{Enter}{End}');
    expect(choose).toHaveBeenCalledExactlyOnceWith('5');
    expect(document.activeElement).toBe(slots('status-grid-cell').at(-1));
    await pressTab();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('After');
  });

  test('what is wrong has a sign and is counted', async () => {
    await renderIn(design, <StatusGrid label="Engines" groups={[{ id: 'all', cells }]} />);
    expect(slots('status-grid-sign')).toHaveLength(1);
    expect(slot('status-grid-summary').textContent).toBe('11 OK1 Failed');
  });
});
