import { Sparkline } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const size = { width: 100, height: 20 };
/** The places in a path: how far from the left, and how far from the top. */
const placesOf = (path: Element): number[][] =>
  [...path.getAttribute('d')!.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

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
    expect(slots('sparkline')[1]!.hasAttribute('role')).toBe(false);
  });

  test('a gap is a gap, and the last part is another line when it is not complete', async () => {
    await renderIn(design, <Sparkline incomplete label="Up" points={[1, 2, null, 3, 4, 5]} />);
    expect(slots('sparkline-line').map(({ dataset }) => dataset['incomplete'])).toEqual([undefined, undefined, '']);
    expect(slot('sparkline-end').getAttribute('d')).toBe('M100.00 0.00h0');
  });

  test('a value between two gaps is a dot', async () => {
    await renderIn(design, <Sparkline label="Up" points={[0, 2, null, 4, Number.NaN, 1, 2]} />);
    const [, , dot] = slots('sparkline-line');
    expect(dot!.getAttribute('d')).toBe('M50.00 0.00h0');
    expect(slots('sparkline-line')).toHaveLength(3);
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

  test('all the same is a line in the middle, and nothing at all lies on the ground', async () => {
    await renderIn(
      design,
      <>
        <Sparkline label="Same" points={[4, 4]} />
        <Sparkline label="No errors" type="area" points={[0, 0]} />
      </>,
    );
    expect(slots('sparkline-line').map((line) => placesOf(line).map(([, y]) => y))).toEqual([
      [10, 10],
      [20, 20],
    ]);
  });

  test('bars stand on zero, and the ends of the scale are those of the app', async () => {
    await renderIn(
      design,
      <>
        <Sparkline label="Profit" type="bar" points={[4, -4, null]} incomplete />
        <Sparkline label="Full" points={[0, 50, 200]} min={0} max={100} />
      </>,
    );
    const bars = slots('sparkline-bar').map((bar) => [bar.getAttribute('y'), bar.getAttribute('height')].map(Number));
    expect(bars).toEqual([
      [0, 10],
      [10, 10],
    ]);
    expect(placesOf(slot('sparkline-line')).map(([, y]) => y)).toEqual([20, 10, 0]);
  });

  test('thousands of values are a few marks, and the peak is one of them', async () => {
    const points = Array.from({ length: 5000 }, (_, index) => (index === 2517 ? -90 : index % 7));
    await renderIn(
      design,
      <>
        <Sparkline label="Bars" type="bar" points={points} incomplete />
        <Sparkline label="Line" points={points} />
      </>,
    );
    const bars = slots('sparkline-bar');
    expect(bars).toHaveLength(50);
    expect(Math.max(...bars.map((bar) => Number(bar.getAttribute('height'))))).toBeGreaterThan(18);
    expect(bars.map(({ dataset }) => dataset['incomplete']).lastIndexOf('')).toBe(49);
    const line = placesOf(slot('sparkline-line'));
    expect(line.length).toBeLessThanOrEqual(404);
    expect(line.some(([, y]) => y === 20)).toBe(true);
  });

  test('the newest value is where people stop reading', async () => {
    const line = (
      <div style={{ width: 200 }}>
        <Sparkline label="Rising" points={[1, 2, 3]} style={size} />
      </div>
    );
    const screen = await renderIn(design, line);
    const far = (): number =>
      slot('sparkline-end').getBoundingClientRect().left - slot('sparkline').getBoundingClientRect().left;
    expect(far()).toBeGreaterThan(80);
    await screen.unmount();
    await renderIn(design, line, { direction: 'rtl' });
    expect(far()).toBeLessThan(20);
  });

  test('takes what a span takes, and is never wider than its cell', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <div style={{ width: 40 }}>
        <Sparkline
          ref={ref}
          id="trend"
          title="Bookings"
          label="Rising"
          type="area"
          color="danger"
          points={[1, 2, 3]}
          style={size}
        />
      </div>,
    );
    const root = slot('sparkline');
    expect(ref).toHaveBeenCalledWith(root);
    expect([root.id, root.title, root.dataset['color'], root.dataset['type']]).toEqual([
      'trend',
      'Bookings',
      'danger',
      'area',
    ]);
    expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(40);
    expect(getComputedStyle(root).getPropertyValue('--ui-category-line')).toBe(
      getComputedStyle(root).getPropertyValue('--ui-color-danger-text'),
    );
  });
});
