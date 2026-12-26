import { Separator, Stack, Text } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, slot } from '../support/render';

describe.each(designs)('Separator in $id', (design) => {
  test('says which way it goes, and the word in it', async () => {
    const screen = await renderAgainIn(design, <Separator label="or" />);
    await expect.element(screen.getByRole('separator', { name: 'or' })).toBeVisible();
    await screen.rerender(<Separator orientation="vertical" />);
    expect(slot('separator').getAttribute('aria-orientation')).toBe('vertical');
  });

  test('is as long as the row or the column that it stands in, and gives on what an app adds', async () => {
    const ref = React.createRef<HTMLDivElement>();
    const stack = (direction: 'column' | 'row'): React.ReactElement => (
      <div style={{ width: 300 }}>
        <Stack direction={direction}>
          <Text>Veldhaven</Text>
          <Separator
            ref={ref}
            id="line"
            aria-label="Harbours"
            orientation={direction === 'row' ? 'vertical' : 'horizontal'}
          />
          <Text>Sundholm</Text>
        </Stack>
      </div>
    );
    const screen = await renderAgainIn(design, stack('column'));
    expect(slot('separator').getBoundingClientRect().width).toBeCloseTo(300, 0);
    await expect.element(screen.getByRole('separator', { name: 'Harbours' })).toBeInTheDocument();
    await screen.rerender(stack('row'));
    const line = slot('separator').getBoundingClientRect();
    expect(line.height).toBeCloseTo(slot('stack').getBoundingClientRect().height, 0);
    expect(ref.current).toBe(slot('separator'));
    expect(ref.current!.id).toBe('line');
  });

  test('a long word in it stays inside on a small phone', async () => {
    await renderAgainIn(
      design,
      <div style={{ width: 200 }}>
        <Separator label="oder mit der Fahrgastinformationsanlagensteuerung" />
      </div>,
    );
    expect(slot('separator').scrollWidth).toBeLessThanOrEqual(201);
  });
});
