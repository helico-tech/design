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

  test('without a number the line takes the whole width', async () => {
    await renderIn(design, <Progress aria-label="Sending" value={40} showValue="none" style={{ inlineSize: 180 }} />);
    expect(slot('progress-track').getBoundingClientRect().width).toBeCloseTo(180, 0);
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

  test.each(['bar', 'ring'] as const)('a %s of something that is no number knows nothing', async (shape) => {
    // 0 of 0 files.
    await renderIn(design, <Progress aria-label="Sending" value={Number.NaN} shape={shape} />);
    expect(slot('progress').dataset['indeterminate']).toBe('');
    expect(slot('progress').ariaValueText).toBe('Loading');
    expect(slots('progress-value')).toHaveLength(0);
  });

  test('the line follows the value, also back to nobody knows', async () => {
    const screen = await renderAgainIn(design, <Progress aria-label="Sending" value={3} min={2} max={6} />);
    const part = (): string => slot('progress-track').style.getPropertyValue('--ui-part');
    expect(part()).toBe('0.25');
    expect(slot('progress-value').textContent).toBe('25%');
    await screen.rerender(<Progress aria-label="Sending" value={null} />);
    expect(part()).toBe('');
    await screen.rerender(<Progress aria-label="Sending" value={99.99} />);
    expect(slot('progress-value').textContent).toBe('99%');
    expect(slot('progress').dataset['complete']).toBeUndefined();
  });

  test('the value is written as the app asks, in the language of the page', async () => {
    const megabytes = { style: 'unit', unit: 'megabyte', minimumFractionDigits: 1 } as const;
    const screen = await renderAgainIn(
      design,
      <Progress label="Senden" value={3} max={12} showValue="total" format={megabytes} />,
      { locale: 'de-DE', strings: { ofTotal: '{value} von {total}', loading: 'Lädt' } },
    );
    expect(slot('progress-value').textContent.replaceAll(/\s/g, ' ')).toBe('3,0 MB von 12,0 MB');
    expect(slot('progress').ariaValueText?.replaceAll(/\s/g, ' ')).toBe('3,0 MB von 12,0 MB');
    await screen.rerender(<Progress label="Senden" value={3} max={12} showValue="none" size="lg" />);
    expect(slots('progress-value')).toHaveLength(0);
    expect(slot('progress').dataset['size']).toBe('lg');
    await screen.rerender(<Progress label="Senden" value={null} />);
    expect(slot('progress').ariaValueText).toBe('Lädt');
  });
});
