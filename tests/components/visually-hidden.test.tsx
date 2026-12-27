import { VisuallyHidden } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('VisuallyHidden in $id', (design) => {
  test('takes no room and is still heard', async () => {
    const screen = await renderIn(
      design,
      <button type="button">
        12<VisuallyHidden> minutes late</VisuallyHidden>
      </button>,
    );
    await expect.element(screen.getByRole('button', { name: '12 minutes late' })).toBeVisible();
    expect(getComputedStyle(slot('visually-hidden')).clipPath).toBe('inset(50%)');
  });

  test('makes nothing wider or higher, and takes attributes', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <div style={{ inlineSize: 60, overflow: 'auto' }}>
        12
        <VisuallyHidden ref={ref} id="late" lang="de">
          {'Minuten Verspätung wegen des Sturms '.repeat(20)}
        </VisuallyHidden>
      </div>,
    );
    const words = slot('visually-hidden');
    expect(ref).toHaveBeenCalledWith(words);
    expect([words.id, words.lang]).toEqual(['late', 'de']);
    const around = words.parentElement!;
    expect(around.scrollWidth).toBeLessThanOrEqual(around.clientWidth);
    expect(around.scrollHeight).toBeLessThanOrEqual(around.clientHeight + 1);
  });
});
