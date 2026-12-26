import { Meter } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';

describe.each(designs)('Meter in $id', (design) => {
  test('people see and hear the same amount, in the language of the page', async () => {
    const screen = await renderIn(design, <Meter label="Load" value={1512} max={2640} showValue="total" />, {
      locale: 'nl-NL',
      strings: { ofTotal: '{value} van {total}' },
    });
    const meter = screen.getByRole('meter', { name: 'Load' });
    await expect.element(meter).toHaveAttribute('aria-valuetext', '1.512 van 2.640');
    await expect.element(meter).toHaveAttribute('aria-valuenow', '1512');
    expect(slot('meter-value').textContent).toBe('1.512 van 2.640');
  });

  test('people see the label', async () => {
    await renderIn(design, <Meter label="Passengers" value={3} />);
    expect(getComputedStyle(slot('meter-label')).clipPath).toBe('none');
    expect(slot('meter-label').getBoundingClientRect().width).toBeGreaterThan(20);
  });

  test('the line is as long as the value, also outside the range', async () => {
    const screen = await renderAgainIn(design, <Meter aria-label="Load" value={300} max={640} />);
    const part = (): number => Number(getComputedStyle(slot('meter-track')).getPropertyValue('--ui-part'));
    const width = (): number => slot('meter-indicator').getBoundingClientRect().width / slot('meter-track').clientWidth;
    expect(part()).toBeCloseTo(300 / 640);
    // A design may round it to whole blocks.
    expect(Math.abs(width() - 300 / 640)).toBeLessThan(0.1);
    await screen.rerender(<Meter aria-label="Load" value={900} max={640} />);
    expect(part()).toBe(1);
    await screen.rerender(<Meter aria-label="Load" value={5} max={0} />);
    expect(part()).toBe(0);
  });

  test.each([
    [{ warning: 70, danger: 84 }, 60, 'neutral'],
    [{ warning: 70, danger: 84 }, 70, 'warning'],
    [{ warning: 70, danger: 84 }, 84, 'danger'],
    [{ warning: 12, danger: 8 }, 20, 'neutral'],
    [{ warning: 12, danger: 8 }, 10, 'warning'],
    [{ warning: 12, danger: 8 }, 6, 'danger'],
  ])('with %o the value %i is %s', async (limits, value, tone) => {
    await renderIn(design, <Meter aria-label="Load" value={value} limits={limits} />);
    expect(slot('meter').dataset['tone']).toBe(tone);
    // Never only a colour: a glyph for the eye and a word for the ear.
    expect(slot('meter').querySelectorAll('[data-slot="icon"]')).toHaveLength(tone === 'neutral' ? 0 : 1);
    const heard = slot('meter').getAttribute('aria-valuetext');
    expect(heard).toBe(`${value}%${{ neutral: '', warning: ', Warning', danger: ', Problem' }[tone]}`);
  });

  test('says its message, and never says full too early', async () => {
    await renderIn(
      design,
      <Meter label="Cars" value={639} max={640} limits={{ warning: 600 }} message="Almost full" />,
    );
    expect(slot('meter').getAttribute('aria-valuetext')).toBe('99%, Almost full');
    expect(slot('meter-message').textContent).toBe('Almost full');
  });
});
