import { Button, Dialog, Drawer, Menu, MenuItem, Popover, Select } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { packagedDesigns } from '../support/designs';
import { renderIn, slot } from '../support/render';

const button = <Button>Open</Button>;
const layers = {
  menu: (
    <Menu trigger={button} defaultOpen>
      <MenuItem>Print</MenuItem>
    </Menu>
  ),
  'select-popup': <Select aria-label="Port" defaultOpen items={[{ value: 'a', label: 'Veldhaven' }]} />,
  popover: (
    <Popover trigger={button} title="Wind" defaultOpen>
      West
    </Popover>
  ),
  dialog: (
    <Dialog title="Wind" defaultOpen>
      West
    </Dialog>
  ),
  drawer: (
    <Drawer title="Wind" defaultOpen>
      West
    </Drawer>
  ),
};

/** The ground comes from `layer.css`, so a component without its own look already stands out from the page. */
describe.each(packagedDesigns)('Layers in $id', (design) => {
  test.each(Object.keys(layers) as (keyof typeof layers)[])('%s has a ground and an edge', async (name) => {
    await renderIn(design, layers[name]);
    await expect.poll(() => document.querySelectorAll(`[data-slot="${name}"]`).length).toBe(1);
    expect(slot(name).dataset['layer']).toBeDefined();
    const { backgroundColor, borderTopWidth, boxShadow, borderInlineStartWidth } = getComputedStyle(slot(name));
    expect(backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect([borderTopWidth, borderInlineStartWidth, boxShadow].some((one) => one !== '0px' && one !== 'none')).toBe(
      true,
    );
  });
});
