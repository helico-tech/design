import '../../apps/showcase/src/showcase.css';
import { ForceLook } from '../../apps/showcase/src/kit/matrix';
import { scenes as autocomplete } from '../../apps/showcase/src/pages/kit/autocomplete';
import { scenes as errors } from '../../apps/showcase/src/pages/kit/error-summary';
import FieldArrayKit from '../../apps/showcase/src/pages/kit/field-array';
import { scenes as inlineEdit } from '../../apps/showcase/src/pages/kit/inline-edit';
import InspectorKit from '../../apps/showcase/src/pages/kit/inspector';
import SaveBarKit from '../../apps/showcase/src/pages/kit/save-bar';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settleSize } from '../support/render';

const Editing = inlineEdit.editing;
const Sent = errors.sent;
const Open = autocomplete.open;

test('a change inside ForceLook does not rewrite a state that is already set', async () => {
  const screen = await renderIn(
    designs[0]!,
    <ForceLook slot="slider-thumb" look="dragging">
      <span data-slot="slider-thumb" />
    </ForceLook>,
  );
  const target = screen.container.querySelector('[data-slot="slider-thumb"]')!;
  expect(target).toHaveAttribute('data-dragging');
  const observer = new MutationObserver(() => {});
  observer.observe(target, { attributeFilter: ['data-dragging'] });
  target.append(document.createElement('span'));
  // ForceLook's observer runs at the microtask checkpoint.
  await Promise.resolve();
  expect(observer.takeRecords()).toHaveLength(0);
  observer.disconnect();
});

describe.each(designs)('Form kit specimens in $id', (design) => {
  test('fits non-matrix examples on a phone and keeps the complete and editing examples readable', async () => {
    await page.viewport(320, 680);
    const screen = await renderIn(
      design,
      <>
        <div className="kit">
          <main>
            <SaveBarKit />
            <InspectorKit />
            <FieldArrayKit />
          </main>
        </div>
        <div className="scene" data-component="inline-edit">
          <Editing />
        </div>
        <div className="scene" data-component="error-summary">
          <Sent />
        </div>
      </>,
    );
    await settleSize();
    const examples = [...screen.container.querySelectorAll<HTMLElement>('.kit-specimen')];
    expect(examples.length).toBeGreaterThanOrEqual(8);
    for (const example of examples) {
      expect(example.getBoundingClientRect().right).toBeLessThanOrEqual(320);
      const panel = example.closest('.kit-panel-body');
      if (panel) expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth + 1);
    }
    const confirmation = screen.container.querySelector('[data-slot="save-bar"][data-complete]');
    expect(confirmation?.textContent).toBe('Saved');
    const edit = screen.getByRole('textbox', { name: 'Name of the quay' });
    expect(edit.element().closest('[data-slot="field-frame"]')).toHaveAttribute('data-look', 'focus');
    const ship = screen.getByRole('textbox', { name: 'Ship' }).element();
    const quay = screen.getByRole('combobox', { name: 'Quay' }).element();
    expect(quay.getBoundingClientRect().top).toBeGreaterThan(ship.getBoundingClientRect().bottom + 4);
    await page.viewport(900, 680);
    await expect
      .poll(() => screen.container.querySelector('[data-slot="inspector"]')!.getBoundingClientRect().width)
      .toBeGreaterThan(420);
  });

  test('fits the open Autocomplete scene without clipping its field', async () => {
    await page.viewport(320, 680);
    const screen = await renderIn(
      design,
      <div className="scene" data-component="autocomplete">
        <Open />
      </div>,
    );
    const field = screen.getByRole('combobox', { name: 'Street' });
    await expect.element(field).toBeVisible();
    expect(field.element().getBoundingClientRect().right).toBeLessThanOrEqual(320);
  });
});
