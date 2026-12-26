import { Spinner } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';

describe.each(designs)('Spinner in $id', (design) => {
  test('says what it waits for', async () => {
    const screen = await renderAgainIn(design, <Spinner />);
    await expect.element(screen.getByRole('status')).toHaveTextContent('Loading');
    await screen.rerender(<Spinner>Looking for ships</Spinner>);
    await expect.element(screen.getByText('Looking for ships')).toBeVisible();
    expect(slot('spinner').textContent).toBe('Looking for ships');
  });

  test('keeps its place until it shows', async () => {
    await renderIn(design, <Spinner delay={300} />);
    const { width, height } = slot('spinner').getBoundingClientRect();
    expect(getComputedStyle(slot('spinner')).visibility).toBe('hidden');
    expect(width).toBeGreaterThan(0);
    await expect.poll(() => getComputedStyle(slot('spinner')).visibility).toBe('visible');
    const after = slot('spinner').getBoundingClientRect();
    expect([after.width, after.height]).toEqual([width, height]);
  });

  test('is heard only once it shows, in the words of the app', async () => {
    const screen = await renderAgainIn(design, <Spinner delay={200} label="Looking for ships" size="lg" />);
    expect(slot('spinner').textContent).toBe('');
    expect(slot('spinner').dataset['size']).toBe('lg');
    await expect.element(screen.getByRole('status')).toHaveTextContent('Looking for ships');
    // The wait is over when the app says so.
    await screen.rerender(<Spinner key="other" delay={60_000} />);
    expect(slot('spinner').dataset['waiting']).toBe('');
    await screen.rerender(<Spinner key="other" delay={0} />);
    await expect.poll(() => slot('spinner').dataset['waiting']).toBeUndefined();
  });
});
