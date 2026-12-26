import { Progress } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Progress in $id', (design) => {
  test.each(['bar', 'ring'] as const)('a %s says how far it is, and when nobody knows', async (shape) => {
    const screen = await renderAgainIn(
      design,
      <Progress label="Sending" value={3} max={12} showValue="total" shape={shape} />,
    );
    const progress = screen.getByRole('progressbar', { name: 'Sending' });
    await expect.element(progress).toHaveAttribute('aria-valuetext', '3 of 12');
    await screen.rerender(<Progress label="Sending" value={null} shape={shape} />);
    await expect.element(progress).toHaveAttribute('data-indeterminate');
    await expect.element(progress).not.toHaveAttribute('aria-valuenow');
    expect(slots('progress-value')).toHaveLength(0);
    await screen.rerender(<Progress label="Sending" value={100} shape={shape} />);
    await expect.element(progress).toHaveAttribute('data-complete');
  });

  test('people see the label', async () => {
    await renderIn(design, <Progress label="Sending the list" value={3} />);
    expect(getComputedStyle(slot('progress-label')).clipPath).toBe('none');
    expect(slot('progress-label').getBoundingClientRect().width).toBeGreaterThan(20);
  });

  test('a ring shows its part without a style', async () => {
    await renderIn(design, <Progress aria-label="Sending" value={40} shape="ring" />);
    expect(slot('progress-ring-value').getAttribute('stroke-dasharray')).toBe('0.4 1');
    expect(slot('progress-ring').querySelector('[style]')).toBeNull();
  });

  test('a ring without progress has no dot', async () => {
    await renderIn(design, <Progress aria-label="Sending" value={0} shape="ring" />);
    expect(slots('progress-ring-value')).toHaveLength(0);
  });
});
