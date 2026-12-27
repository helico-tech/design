import { Grid } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

const beside = (): number => getComputedStyle(slot('grid')).gridTemplateColumns.split(' ').length;
const things = Array.from({ length: 6 }, (_, index) => <div key={index}>{index}</div>);

describe.each(designs)('Grid in $id', (design) => {
  test.each([
    [1200, 3, 3],
    [1200, 2, 2],
    [600, 3, 2],
    [320, 3, 1],
    // Narrower than one column may be: it takes what there is.
    [150, 3, 1],
  ] as const)('in %i pixels with at most %i has %i beside each other', async (inlineSize, columns, wanted) => {
    await renderIn(
      design,
      <div style={{ inlineSize }}>
        <Grid columns={columns}>{things}</Grid>
      </div>,
    );
    expect(beside()).toBe(wanted);
    expect(slot('grid').scrollWidth).toBeLessThanOrEqual(inlineSize + 1);
  });

  test('takes every prop, and one in another does not take over its columns', async () => {
    const ref = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ inlineSize: 720 }}>
        <Grid
          ref={ref}
          columns={6}
          minWidth="xs"
          gap="none"
          align="center"
          render={<ul aria-label="Ships" />}
          className="mine"
        >
          <li style={{ blockSize: 100 }}>Tall</li>
          <li>
            <Grid>
              <div>One</div>
            </Grid>
          </li>
        </Grid>
      </div>,
    );
    const list = screen.getByRole('list', { name: 'Ships' }).element() as HTMLElement;
    expect(ref).toHaveBeenCalledWith(list);
    expect(list.className).toBe('mine');
    const style = getComputedStyle(list);
    expect(style.gridTemplateColumns.split(' ')).toHaveLength(5);
    expect(Number.parseFloat(style.columnGap)).toBe(0);
    expect(style.alignItems).toBe('center');
    const inner = getComputedStyle(list.querySelector('[data-slot="grid"]')!);
    expect(inner.gridTemplateColumns.split(' ')).toHaveLength(1);
    expect(Number.parseFloat(inner.columnGap)).toBeGreaterThan(0);
  });

  test('gives the things in a row one height, and goes from right to left', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 600 }}>
        <Grid columns={2}>
          <div>Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz</div>
          <div style={{ minBlockSize: 90 }}>B</div>
        </Grid>
      </div>,
      { direction: 'rtl' },
    );
    const [first, second] = [...slot('grid').children].map((one) => one.getBoundingClientRect());
    expect(first!.height).toBe(second!.height);
    expect(first!.left).toBeGreaterThan(second!.left);
    // A long word does not make its column wider than the other.
    expect(Math.abs(first!.width - second!.width)).toBeLessThanOrEqual(1);
  });
});
