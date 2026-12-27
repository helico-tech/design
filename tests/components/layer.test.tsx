import {
  Button,
  createToastQueue,
  Dialog,
  Drawer,
  HoverCard,
  Link,
  Menu,
  MenuItem,
  Popover,
  Select,
  Toaster,
} from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { commands } from 'vitest/browser';
import { packagedDesigns } from '../support/designs';
import { renderIn, slot } from '../support/render';

const button = <Button>Open</Button>;
function Message(): React.ReactElement {
  const [queue] = React.useState(createToastQueue);
  React.useEffect(() => void queue('Sent', { id: 'sent', duration: 'stay' }), [queue]);
  return <Toaster queue={queue} />;
}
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
  'hover-card': (
    <HoverCard trigger={<Link href="#wind">Wind</Link>} defaultOpen>
      West
    </HoverCard>
  ),
  toast: <Message />,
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

  test.each(Object.keys(layers) as (keyof typeof layers)[])('%s has an edge in forced colours', async (name) => {
    await commands.emulateMedia({ forcedColors: 'active' });
    await renderIn(design, layers[name]);
    await expect.poll(() => document.querySelectorAll(`[data-slot="${name}"]`).length).toBe(1);
    // There the browser takes the shadow away, and the ground of a layer is that of the page.
    const styles = getComputedStyle(slot(name));
    const sides = (['Top', 'Right', 'Bottom', 'Left'] as const).filter(
      (side) =>
        Number.parseFloat(styles[`border${side}Width`]) > 0 &&
        styles[`border${side}Style`] !== 'none' &&
        styles[`border${side}Color`] !== styles.backgroundColor,
    );
    // A sheet needs none where it touches the edge of the window, and a list none where it hangs on its field.
    expect(sides.length, sides.join(' ')).toBeGreaterThanOrEqual(name === 'drawer' ? 1 : 3);
  });
});
