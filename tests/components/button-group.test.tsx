import { Button, ButtonGroup, ButtonGroupText } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('ButtonGroup in $id', (design) => {
  test('is a group with a name', async () => {
    const screen = await renderIn(
      design,
      <ButtonGroup label="Zoom" id="zoom">
        <Button>Smaller</Button>
        <ButtonGroupText>100%</ButtonGroupText>
        <Button>Larger</Button>
      </ButtonGroup>,
    );
    await expect.element(screen.getByRole('group', { name: 'Zoom' })).toHaveAttribute('id', 'zoom');
    expect(slot('button-group').hasAttribute('data-attached')).toBe(true);
    await expect.element(screen.getByText('100%')).toBeVisible();
  });
});
