import { Steps, type Step } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';

const steps: readonly Step[] = [
  { id: 'booking', label: 'Booking', interactive: true },
  { id: 'travelers', label: 'Travelers', interactive: true, invalid: true },
  { id: 'pay', label: 'Pay', disabled: true },
  { id: 'review', label: 'Review', href: '#review' },
];

describe.each(designs)('Steps in $id', (design) => {
  test('summarizes the current step on a phone and allows only reachable steps', async () => {
    await page.viewport(320, 600);
    const screen = await renderIn(design, <Steps steps={steps} />, { direction: 'rtl' });
    const travelers = screen.getByRole('button', { name: 'Travelers' });
    (travelers.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(travelers).toHaveAttribute('aria-current', 'step');
    expect(slot('steps-summary').textContent).toBe('Step 2 of 4: Travelers');
    expect(slot('steps-summary').getClientRects().length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Pay' }).query()).toBeNull();
    await expect.element(screen.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '#review');
    expect(slot('steps').scrollWidth).toBeLessThanOrEqual(320);
  });

  test('a controlled step requests a change without taking it', async () => {
    const change = vi.fn();
    const view = (current: string): React.ReactElement => (
      <Steps steps={steps} current={current} onStepChange={change} />
    );
    const screen = await renderAgainIn(design, view('booking'));
    await screen.getByRole('button', { name: 'Travelers' }).click();
    expect(change).toHaveBeenLastCalledWith('travelers');
    await expect.element(screen.getByRole('button', { name: 'Booking' })).toHaveAttribute('aria-current', 'step');
    await screen.rerender(view('travelers'));
    await expect.element(screen.getByRole('button', { name: 'Travelers' })).toHaveAttribute('aria-current', 'step');
  });
});
