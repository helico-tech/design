import { Grid } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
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
});
