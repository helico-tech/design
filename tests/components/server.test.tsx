import {
  Checkbox,
  CheckboxGroup,
  type DesignDefinition,
  DesignProvider,
  NumberField,
  RadioGroup,
  Slider,
  Switch,
  TextArea,
} from '@helico-tech/ui';
import type * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, test } from 'vitest';
import { packagedDesigns } from '../support/designs';
import { renderIn, settle } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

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
const page = (design: DesignDefinition): React.ReactElement => (
  <DesignProvider design={design}>{controls}</DesignProvider>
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
  await settle();
  expect(placesIn(container)).toEqual(wanted);
  expect(container.querySelector('[data-slot="text-area-count"]')!.textContent).toBe('4Characters: 4');
  // React only sees that the HTML is not what it made: in a real browser the blocked styles are still there to read.
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});
