import {
  Avatar,
  Checkbox,
  CheckboxGroup,
  Collapsible,
  type DesignDefinition,
  DescriptionList,
  DesignProvider,
  FormattedNumber,
  Meter,
  NumberField,
  Progress,
  RadioGroup,
  ScrollArea,
  Skeleton,
  Slider,
  Switch,
  Table,
  TextArea,
} from '@helico-tech/ui';
import * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, test } from 'vitest';
import { packagedDesigns } from '../support/designs';
import { reading } from '../support/new-parts';
import { renderIn, settle } from '../support/render';
import { takeConsoleMessages } from '../support/setup';
import { work } from '../support/work-parts';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const controls = (
  <div style={{ width: 400 }}>
    <Checkbox label="Mail" name="mail" defaultChecked />
    <Switch label="Night" name="night" />
    <CheckboxGroup aria-label="Ports" items={ports} name="ports" />
    <RadioGroup aria-label="Port" items={ports} />
    <NumberField aria-label="Load" name="load" defaultValue={8} min={0} />
    <Slider aria-label="Speed" defaultValue={30} marks={[{ value: 50, label: 'Half' }]} showValue />
    <Slider aria-label="Range" defaultValue={[20, 60]} />
    <TextArea aria-label="Note" defaultValue={'1\n2\n3\n4\n5\n6\n7\n8'} minRows={2} maxRows={5} />
    <TextArea aria-label="Remark" showCount />
  </div>
);
const facts = (
  <div style={{ width: 400 }}>
    <Meter label="Load" value={512} max={640} showValue="total" limits={{ warning: 500 }} />
    <Meter aria-label="Cars" value={30} />
    <Progress label="Sending" value={40} />
    <Progress aria-label="Sending" value={null} shape="ring" />
    <Skeleton lines={2} />
    <Avatar name="Ines Achterberg" color="auto" />
    <Collapsible title="Crew" defaultOpen>
      Seven people
    </Collapsible>
    <Collapsible title="Cargo">Nothing</Collapsible>
    <DescriptionList items={[{ label: 'Cars', value: <FormattedNumber value={1234.5} /> }]} />
    <ScrollArea scrolls="both">Short</ScrollArea>
    <Table
      label="Ports"
      columns={[{ id: 'name', header: 'Port', cell: ({ label }: { label: string }) => label }]}
      rows={ports}
      getRowId={({ value }) => value}
    />
  </div>
);
const page = (design: DesignDefinition, children: React.ReactNode = controls): React.ReactElement => (
  <DesignProvider design={design}>{children}</DesignProvider>
);

/** Every element that people can see, with its place. */
function placesIn(container: Element): string[] {
  const { left, top } = container.getBoundingClientRect();
  return [...container.querySelectorAll('[data-slot], input')].map((element) => {
    const box = element.getBoundingClientRect();
    const name = element.getAttribute('data-slot') ?? `input ${element.getAttribute('type') ?? ''}`;
    const isHidden = name.startsWith('input') && getComputedStyle(element).clipPath !== 'none';
    const place = [box.left - left, box.top - top, box.width, box.height].map((number) => Math.round(number));
    return `${name} ${isHidden ? 'hidden' : place.join(' ')}`;
  });
}

const added: HTMLElement[] = [];
afterEach(() => {
  for (const element of added.splice(0)) element.remove();
});

/**
 * A strict content policy blocks every `style` in the HTML of a server, and lets scripts set one later. So this is the page
 * as such a browser has it: without them. React does not notice that they are gone.
 */
test.each(packagedDesigns)('looks the same after a server and a strict content policy in $id', async (design) => {
  const screen = await renderIn(design, controls);
  await settle();
  const wanted = placesIn(screen.container);
  await screen.unmount();

  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(page(design));
  expect(container.querySelector('script'), 'a script that the policy blocks').toBeNull();
  for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
  // The width is a style of this test, and not of a component.
  container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';
  // Before React starts people must not see the inputs of the browser beside ours.
  const inputs = [...container.querySelectorAll('input[aria-hidden="true"]')];
  expect(inputs.length).toBeGreaterThan(5);
  for (const input of inputs) expect(getComputedStyle(input).clipPath).toBe('inset(50%)');
  // What people typed before React started.
  const [, remark] = container.querySelectorAll('textarea');
  remark!.value = 'Late';

  const root = hydrateRoot(container, page(design));
  await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
  expect(container.querySelector('[data-slot="text-area-count"]')!.textContent).toBe('4Characters: 4');
  // React only sees that the HTML is not what it made: in a real browser the blocked styles are still there to read.
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});

test.each(packagedDesigns)('facts look the same after a server and a strict content policy in $id', async (design) => {
  const screen = await renderIn(design, facts);
  await settle();
  const wanted = placesIn(screen.container);
  await screen.unmount();

  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(page(design, facts));
  expect(container.querySelector('script'), 'a script that the policy blocks').toBeNull();
  for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
  container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';
  // Base UI has a letter in a meter for a screen reader. People must not see it.
  const letters = [...container.querySelectorAll('span[role="presentation"]:not([data-slot])')];
  expect(letters.length).toBeGreaterThan(2);
  for (const letter of letters) expect(getComputedStyle(letter).clipPath).toBe('inset(50%)');

  const root = hydrateRoot(container, page(design, facts));
  await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});

test.each(packagedDesigns)('texts look the same after a server and a strict content policy in $id', async (design) => {
  const parts = <div style={{ width: 400 }}>{reading}</div>;
  const screen = await renderIn(design, parts, { platform: 'other' });
  await settle();
  const wanted = placesIn(screen.container);
  await screen.unmount();

  let hasStarted = false;
  function Started(): null {
    React.useEffect(() => {
      hasStarted = true;
    }, []);
    return null;
  }
  const app = (
    <DesignProvider design={design} platform="other">
      {parts}
      <Started />
    </DesignProvider>
  );
  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(app);
  expect(container.querySelector('script'), 'a script that the policy blocks').toBeNull();
  for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
  container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';
  // A picture has its place before any script has run.
  const [picture] = container.querySelectorAll('[data-slot="image-frame"]');
  const { width, height } = picture!.getBoundingClientRect();
  expect(Math.abs(width / height - 16 / 9)).toBeLessThan(0.05);

  const root = hydrateRoot(container, app);
  // The HTML is so good that it already looks right before React is there.
  await expect.poll(() => hasStarted, { timeout: 5000 }).toBe(true);
  await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});

test.each(packagedDesigns)('work looks the same after a server and a strict content policy in $id', async (design) => {
  // Wide enough for the columns of a table and for two panes.
  const parts = <div style={{ width: 800 }}>{work}</div>;
  const screen = await renderIn(design, parts);
  await settle();
  const wanted = placesIn(screen.container);
  await screen.unmount();

  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(page(design, parts));
  expect(container.querySelector('script'), 'a script that the policy blocks').toBeNull();
  const own = container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!;
  const styled = [...container.querySelectorAll('[style]')].filter(
    (element) => element.closest('[data-slot]') !== null,
  );
  for (const element of styled) element.removeAttribute('style');
  own.style.width = '800px';
  container.querySelector<HTMLElement>('div:has(> [data-slot="split-view"])')!.style.height = '300px';

  const root = hydrateRoot(container, page(design, parts));
  await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});
