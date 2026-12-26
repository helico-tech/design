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
});
