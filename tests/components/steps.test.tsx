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
  test('keeps focus on a newly current step and describes its state', async () => {
    const change = vi.fn();
    const view = (current: string) => (
      <Steps
        current={current}
        onStepChange={change}
        steps={[
          { id: 'one', label: 'One', complete: true, interactive: current === 'two' },
          { id: 'two', label: 'Two', invalid: true },
        ]}
      />
    );
    const screen = await renderAgainIn(design, view('two'));
    const one = screen.getByRole('button', { name: /One/ });
    (one.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await screen.rerender(view('one'));
    await expect.element(one).toHaveFocus();
    await expect.element(one).toHaveAccessibleDescription('Complete');
    expect(screen.getByText('Two', { exact: true }).last().element().parentElement).toHaveAttribute(
      'aria-description',
      'Has errors',
    );
    await userEvent.keyboard('{Enter}');
    expect(change).toHaveBeenCalledExactlyOnceWith('one');
  });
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

  test('a list that only shows how far people are has nothing to press', async () => {
    const screen = await renderIn(
      design,
      <Steps
        current="b"
        steps={[
          { id: 'a', label: 'Route', complete: true },
          { id: 'b', label: 'Travelers' },
        ]}
      />,
    );
    await expect.element(screen.getByText('Travelers', { exact: true })).toBeVisible();
    expect(screen.container.querySelectorAll('button, a, [tabindex]')).toHaveLength(0);
    expect(screen.container.querySelector('[aria-current="step"]')!.textContent).toContain('Travelers');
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

  test('wraps many steps on a phone without lines that lead nowhere', async () => {
    await page.viewport(320, 700);
    const many = Array.from({ length: 14 }, (_, index) => ({ id: `${index}`, label: `Step ${index}` }));
    await renderIn(design, <Steps steps={many} defaultCurrent="0" />);
    const items = [...document.querySelectorAll('[data-slot="steps-item"]')];
    expect(new Set(items.map((one) => one.getBoundingClientRect().top)).size).toBeGreaterThan(1);
    if (design.id !== 'plain') {
      for (const item of items) expect(getComputedStyle(item, '::after').display).toBe('none');
    }
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});
