import { Inspector, InspectorSection, PropertyRow, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, slot } from '../support/render';

describe.each(designs)('Inspector in $id', (design) => {
  test('says that a property is mixed and lets people edit it in a section', async () => {
    await page.viewport(320, 600);
    const changed = vi.fn();
    const view = (mixed: boolean): React.ReactElement => (
      <Inspector title="Crossings">
        <InspectorSection title="Ports">
          <PropertyRow label="Berth" mixed={mixed}>
            <TextField defaultValue="4" onValueChange={changed} />
          </PropertyRow>
        </InspectorSection>
      </Inspector>
    );
    const screen = await renderAgainIn(design, view(true), { direction: 'rtl' });
    const trigger = screen.getByRole('button', { name: 'Ports' });
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    const field = screen.getByRole('textbox', { name: 'Berth' });
    await expect.element(field).toHaveAccessibleDescription('Mixed');
    await field.click();
    await userEvent.keyboard('{End}A');
    await expect.element(field).toHaveValue('4A');
    expect(changed).toHaveBeenCalled();
    await screen.rerender(view(false));
    expect(document.querySelector('[data-slot="inspector-mixed"]')).toBeNull();
    expect(slot('inspector').scrollWidth).toBeLessThanOrEqual(320);
  });
});
