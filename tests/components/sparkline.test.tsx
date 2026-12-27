import { Sparkline } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Sparkline in $id', (design) => {
  test('has a name or is only a picture', async () => {
    const screen = await renderIn(
      design,
      <>
        <Sparkline label="Rising" points={[1, 2, 3]} />
        <Sparkline label={null} points={[1, 2, 3]} />
      </>,
    );
    await expect.element(screen.getByRole('img', { name: 'Rising' })).toBeInTheDocument();
    expect(slots('sparkline')[1]!.getAttribute('aria-hidden')).toBe('true');
  });

  test('a gap is a gap, and the last part is another line when it is not complete', async () => {
    await renderIn(design, <Sparkline incomplete label="Up" points={[1, 2, null, 3, 4, 5]} />);
    expect(slots('sparkline-line').map(({ dataset }) => dataset['incomplete'])).toEqual([undefined, undefined, '']);
    expect(slot('sparkline-end').getAttribute('d')).toBe('M100.00 0.00h0');
  });

  test('nothing, one value and all the same do not break it', async () => {
    await renderIn(
      design,
      <>
        {(['line', 'area', 'bar'] as const).flatMap((type) =>
          [[], [null], [4], [4, 4]].map((points) => (
            <Sparkline key={`${type} ${points.join(' ')} ${points.length}`} label="x" type={type} points={points} />
          )),
        )}
      </>,
    );
    expect(document.body.innerHTML).not.toContain('NaN');
  });
});
