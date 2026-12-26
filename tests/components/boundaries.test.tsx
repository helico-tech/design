import {
  AppShell,
  type AppShellProps,
  Button,
  ConfirmDialog,
  DesignProvider,
  Dialog,
  Field,
  Fieldset,
  FormSection,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  TextField,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, slot } from '../support/render';

/** React context follows the source, and people see the page. What a container chose ends at a layer or another design. */

const icon = <svg viewBox="0 0 24 24" />;
const content = (
  <>
    <Field label="Ship">
      <TextField />
    </Field>
    <Button>Save</Button>
    <Toolbar label="Inside">
      <ToolbarButton icon={icon}>Edit</ToolbarButton>
    </Toolbar>
  </>
);
const layers: Record<string, React.ReactElement> = {
  Dialog: (
    <Dialog title="Edit" defaultOpen>
      {content}
    </Dialog>
  ),
  ConfirmDialog: (
    <ConfirmDialog title="Sure?" description={content} confirmText="Go" defaultOpen onConfirm={() => {}} />
  ),
};
const shell: AppShellProps = { product: { name: 'Ferries' }, title: 'Departures', children: 'Timetable' };

const containers: Record<string, (layer: React.ReactElement) => React.ReactElement> = {
  'the actions of a frame': (layer) => (
    <AppShell
      {...shell}
      actions={
        <>
          <ToolbarButton icon={icon}>Add</ToolbarButton>
          {layer}
        </>
      }
    />
  ),
  'the inspector of a frame': (layer) => <AppShell {...shell} inspector={layer} defaultInspectorOpen />,
  'a toolbar with words': (layer) => (
    <Toolbar label="Outside" display="label" size="xs">
      {layer}
    </Toolbar>
  ),
  'a form section': (layer) => <FormSection title="Crossing">{layer}</FormSection>,
  'a field in a cell': (layer) => (
    <Field label="Outside" appearance="cell" required disabled>
      {layer}
    </Field>
  ),
  'a joined fieldset that is disabled': (layer) => (
    <Fieldset legend="Outside" layout="joined" disabled>
      {layer}
    </Fieldset>
  ),
  'a closed sidebar': (layer) => (
    <AppShell
      {...shell}
      defaultSidebarOpen={false}
      sidebar={
        <Sidebar label="Main">
          <SidebarSection>
            <SidebarItem icon={icon}>Ships</SidebarItem>
            {layer}
          </SidebarSection>
        </Sidebar>
      }
    />
  ),
};

/** What the controls in the layer got from around them. */
function seen(root: HTMLElement): Record<string, string | boolean | undefined> {
  const one = (name: string): HTMLElement => {
    const element = root.querySelector<HTMLElement>(`[data-slot="${name}"]`);
    if (!element) throw new Error(`There is no ${name} in the layer.`);
    return element;
  };
  const input = one('text-field-input') as HTMLInputElement;
  return {
    size: one('button').dataset['size'],
    orientation: one('field').dataset['orientation'],
    appearance: one('field-frame').dataset['appearance'],
    required: input.required,
    disabled: input.disabled,
    display: one('toolbar').dataset['display'],
  };
}
const nothingChosen = {
  size: 'md',
  orientation: 'vertical',
  appearance: 'form',
  required: false,
  disabled: false,
  display: 'icon',
};

describe.each(designs)('A layer in $id is not part of what it was opened from', (design) => {
  describe.each(Object.entries(containers))('%s', (_, container) => {
    test.each(Object.entries(layers))('%s', async (name, layer) => {
      await renderIn(design, container(layer), { root: true });
      const slotName = name === 'Dialog' ? 'dialog' : 'confirm-dialog-description';
      await expect.poll(() => document.querySelectorAll(`[data-slot="${slotName}"]`).length).toBe(1);
      expect(seen(slot(slotName))).toEqual(nothingChosen);
    });
  });
});

const pairs = packagedDesigns.flatMap((outer) =>
  packagedDesigns.filter((inner) => inner !== outer).map((inner) => ({ outer, inner })),
);
describe.each(pairs)('$inner.id inside $outer.id does not get its choices', ({ outer, inner }) => {
  const nested = (
    <DesignProvider design={inner} className="nested">
      {content}
    </DesignProvider>
  );
  const frames: Record<string, React.ReactElement> = {
    'the inspector of a frame': <AppShell {...shell} inspector={nested} defaultInspectorOpen />,
    'a form section': <FormSection title="Crossing">{nested}</FormSection>,
    'a toolbar with words': (
      <Toolbar label="Outside" display="label" size="lg">
        {nested}
      </Toolbar>
    ),
  };
  test.each(Object.entries(frames))('in %s', async (_, frame) => {
    await renderIn(outer, frame, { root: true });
    expect(seen(document.querySelector<HTMLElement>('.nested')!)).toEqual(nothingChosen);
  });

  test('the accent', async () => {
    await renderIn(outer, nested, { accent: 'pink' });
    const root = document.querySelector<HTMLElement>('.nested');
    expect(root?.dataset['accent']).toBe('default');
    expect(root?.dataset['density']).toBe(inner.options.density);
  });
});

test.each(designs)('A press in a dialog does not reach the field that it was opened from, in $id', async (design) => {
  const screen = await renderIn(
    design,
    <TextField
      aria-label="Ship"
      suffix={
        <Dialog title="Choose a ship" trigger={<Button>Choose</Button>}>
          <Select aria-label="Port" items={[{ value: 'a', label: 'Veldhaven' }]} defaultValue="a" />
          <TextField aria-label="Name" />
          <p>Some text</p>
        </Dialog>
      }
    />,
  );
  await screen.getByRole('button', { name: 'Choose' }).click();
  const name = screen.getByRole('textbox', { name: 'Name' });
  await name.click();
  await expect.element(name).toHaveFocus();
  await screen.getByText('Some text').click();
  expect(document.activeElement).not.toBe(document.querySelector('input[aria-label="Ship"]'));
  await screen.getByRole('combobox', { name: 'Port' }).click();
  await expect.element(screen.getByRole('option', { name: 'Veldhaven' })).toBeVisible();
});
