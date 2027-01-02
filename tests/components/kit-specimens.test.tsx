import '../../apps/showcase/src/showcase.css';
import { ForceLook } from '../../apps/showcase/src/kit/matrix';
import { scenes as autocomplete } from '../../apps/showcase/src/pages/kit/autocomplete';
import { scenes as errors } from '../../apps/showcase/src/pages/kit/error-summary';
import CollectionGridKit from '../../apps/showcase/src/pages/kit/collection-grid';
import FieldArrayKit from '../../apps/showcase/src/pages/kit/field-array';
import { scenes as inlineEdit } from '../../apps/showcase/src/pages/kit/inline-edit';
import InspectorKit from '../../apps/showcase/src/pages/kit/inspector';
import SaveBarKit from '../../apps/showcase/src/pages/kit/save-bar';
import ImageCropperKit from '../../apps/showcase/src/pages/kit/image-cropper';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settleSize } from '../support/render';

// Scene pages are separate documents; these tests exercise the specimens on this page.
vi.mock(import('../../apps/showcase/src/kit/scene'), async (original) => ({
  ...(await original()),
  Scene: () => <></>,
}));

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

test('file specimens show icons and pictures, and the size slider enlarges the pictures', async () => {
  const screen = await renderIn(designs[0]!, <CollectionGridKit />);
  const real = screen.getByRole('region', { name: 'Real use' }).element();
  const states = screen.getByRole('region', { name: 'States' }).element();
  for (const section of [real, states]) {
    expect(section.querySelector('[data-slot="collection-grid-media"] [data-slot="file-icon"]')).not.toBeNull();
    expect(section.querySelector('[data-slot="collection-grid-media"] > img')).not.toBeNull();
  }
  const height = () => real.querySelector('[data-slot="collection-grid-media"] > img')!.getBoundingClientRect().height;
  const before = height();
  (screen.getByRole('slider', { name: 'Size of the pictures' }).element() as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await expect.poll(height).toBeGreaterThan(before + 5);
  expect(real.querySelector('[data-slot="file-icon"]')).toHaveAttribute('data-size', 'xl');
});

test('the resting crop frame and resize handle can take real keyboard focus', async () => {
  const screen = await renderIn(designs[0]!, <ImageCropperKit />);
  const rest = screen.container.querySelector('[data-cell="free/rest"]')!;
  await expect.poll(() => rest.querySelector('[data-slot="crop-resize"]')).not.toBeNull();
  for (const name of ['crop-frame', 'crop-resize']) {
    const part = rest.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
    expect(part.closest('[data-look]')).toBeNull();
    part.focus();
    expect(part).toHaveFocus();
  }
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
