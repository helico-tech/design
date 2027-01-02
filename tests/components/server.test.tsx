import {
  Attachment,
  Avatar,
  Carousel,
  CarouselItem,
  ColorField,
  ColorPicker,
  CompareSlider,
  BarList,
  Checkbox,
  CheckboxGroup,
  Collapsible,
  type DesignDefinition,
  DescriptionList,
  DesignProvider,
  Dropzone,
  FileButton,
  FileIcon,
  FormattedNumber,
  ImageCropper,
  ImageField,
  Meter,
  NumberField,
  Progress,
  RadioGroup,
  RangeIndicator,
  ScrollArea,
  ShowMore,
  Skeleton,
  Slider,
  Sparkline,
  Stat,
  StatGroup,
  StatusGrid,
  SwatchPicker,
  Switch,
  Table,
  TextArea,
} from '@helico-tech/ui';
import { Panel, PanelGrid } from '@helico-tech/ui/board';
import { BarChart, FunnelChart, Heatmap, PieChart, TimeSeriesChart } from '@helico-tech/ui/chart';
import { Calendar, DateField, RecurrenceEditor, TimeRangePicker } from '@helico-tech/ui/date';
import * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { harbourBefore, harbourAfter, paints } from '../../apps/showcase/src/data/file-demo';
import { packagedDesigns } from '../support/designs';
import { dates } from '../support/date-parts';
import { fields } from '../support/field-parts';
import { reading } from '../support/new-parts';
import { renderIn, settle, settleSize } from '../support/render';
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
    <ShowMore lines={2}>{'Passenger check-in is beside the ticket booth. '.repeat(5)}</ShowMore>
    <ShowMore maxHeight={37}>{'Leave by the north ramp after the bell. '.repeat(6)}</ShowMore>
    <ShowMore maxHeight={38}>
      <p>Use the lift by the ticket hall.</p>
      <p>
        <a href="#ramp">North ramp</a>
      </p>
    </ShowMore>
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
const names = ['Norvik', 'Skarholm', 'Tarnby'];
const sold = [{ id: 'sold', label: 'Sold', values: [4, 9, 2] }];
const charts = (
  <div style={{ width: 400 }}>
    <TimeSeriesChart label="Hours" height={120} times={[0, 3_600_000, 7_200_000]} series={sold} />
    <BarChart label="Routes" height={120} title="Route" names={names} series={sold} />
    <PieChart
      label="Shares"
      height={120}
      title="Route"
      valueLabel="Sold"
      slices={names.map((label, index) => ({ id: label, label, value: index + 1 }))}
    />
    <Heatmap
      label="Weeks"
      height={120}
      title="Week"
      columns={names}
      rows={['1', '2']}
      values={[
        [1, 2, 3],
        [4, 5, 6],
      ]}
    />
    <Sparkline label="Rising" points={[1, 2, 3]} />
    <FunnelChart
      label="Tickets"
      height={160}
      title="Step"
      valueLabel="People"
      compareLabel="Last month"
      steps={names.map((label, index) => ({ id: label, label, value: 90 - 30 * index, compare: 80 - 30 * index }))}
    />
    <Stat label="Sold" value={15} change={0.2} period="last week" />
    <StatGroup label="Today">
      <Stat label="Passengers" value={987_654_321_012_345} format={{ minimumFractionDigits: 15 }} />
      <Stat label="Late" value={3} trend={<Sparkline label={null} type="bar" points={[1, 2, 3]} />} />
    </StatGroup>
    <BarList label="Routes" items={names.map((label, index) => ({ id: label, label, value: 3 - index }))} />
    <StatusGrid label="Engines" groups={[{ id: 'all', cells: [{ id: '1', label: 'Engine 1', status: 'late' }] }]} />
    <RangeIndicator label="Oil" value={5} min={0} max={10} low={4} high={6} target={5} />
    <PanelGrid
      label="Notes"
      layout={[
        { id: 'b', column: 0, row: 2, width: 12, height: 1 },
        { id: 'a', column: 0, row: 0, width: 12, height: 2 },
      ]}
    >
      <Panel id="b" title="Second" />
      <Panel id="a" title="First" />
    </PanelGrid>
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

const fileControls = (
  <div style={{ width: 400 }}>
    <FileIcon name="harbour.png" />
    <FileButton name="document" accept=".txt" />
    <Dropzone />
    <Attachment name="night-ferry.txt" status="uploading" progress={34} />
    <SwatchPicker aria-label="Paint" colors={paints} defaultValue={paints[0].value} />
    <ColorPicker defaultValue={paints[1].value} />
    <ColorField defaultValue={paints[2].value} />
    <CompareSlider before={harbourBefore} after={harbourAfter} defaultValue={20} />
    <Carousel label="Quays" itemsPerView={2}>
      <CarouselItem>North</CarouselItem>
      <CarouselItem>South</CarouselItem>
      <CarouselItem>East</CarouselItem>
    </Carousel>
    <ImageCropper src={harbourBefore.src} onCrop={() => undefined} />
    <ImageField defaultValue={harbourAfter.src} />
  </div>
);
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

test.each(packagedDesigns)(
  'file controls look the same after a server and strict content policy in $id',
  async (design) => {
    const screen = await renderIn(design, fileControls);
    await expect.poll(() => screen.container.querySelector('[data-slot="crop-frame"]')).not.toBeNull();
    await settleSize();
    const wanted = placesIn(screen.container);
    await screen.unmount();

    const container = document.createElement('div');
    document.body.prepend(container);
    added.push(container);
    container.innerHTML = renderToString(page(design, fileControls));
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('input[type="file"]')?.getAttribute('accept')).toBe('.txt');
    for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
    container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';
    const root = hydrateRoot(container, page(design, fileControls));
    try {
      await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
      const swatch = container.querySelector<HTMLElement>('[data-slot="swatch-color"]')!;
      expect(swatch.style.getPropertyValue('--ui-swatch-color')).toBe(paints[0].value);
      for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
    } finally {
      root.unmount();
    }
  },
);

test.each(packagedDesigns)('fields look the same after a server and a strict content policy in $id', async (design) => {
  const parts = <div style={{ width: 400 }}>{fields}</div>;
  const screen = await renderIn(design, parts);
  // A long list first learns how much of it is in sight.
  await settleSize();
  const wanted = placesIn(screen.container);
  await screen.unmount();

  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(page(design, parts));
  expect(container.innerHTML, 'a secret that nobody asked for').not.toContain('sk-1234');
  for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
  container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';
  for (const input of container.querySelectorAll('input[aria-hidden="true"]'))
    expect(getComputedStyle(input).clipPath).toBe('inset(50%)');

  const root = hydrateRoot(container, page(design, parts));
  await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});

test('a server never looks at its clock for a date', () => {
  const spy = vi.spyOn(Date, 'now');
  const readers: string[] = [];
  spy.mockImplementation(() => {
    readers.push(new Error('clock').stack ?? '');
    return 0;
  });
  renderToString(
    page(
      packagedDesigns[0]!,
      <>
        <Calendar aria-label="Day" />
        <DateField aria-label="Day" />
        <TimeRangePicker />
        <RecurrenceEditor aria-label="Repeat" start="2026-03-31" defaultValue="FREQ=DAILY" />
      </>,
    ),
  );
  spy.mockRestore();
  expect(readers.filter((stack) => stack.includes('use-now'))).toEqual([]);
});

test.each(packagedDesigns)('dates look the same after a server and a strict content policy in $id', async (design) => {
  const parts = <div style={{ width: 400 }}>{dates}</div>;
  const screen = await renderIn(design, parts);
  await settleSize();
  const wanted = placesIn(screen.container);
  await screen.unmount();

  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(page(design, parts));
  expect(container.querySelector('script'), 'a script that the policy blocks').toBeNull();
  for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
  container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';

  const root = hydrateRoot(container, page(design, parts));
  await expect.poll(() => placesIn(container), { timeout: 5000 }).toEqual(wanted);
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

test.each(packagedDesigns)('charts keep their place and look the same after a server in $id', async (design) => {
  const screen = await renderIn(design, charts, { timeZone: 'UTC' });
  await settle();
  const wanted = placesIn(screen.container);
  expect(wanted.some((place) => place.startsWith('time-series-line'))).toBe(true);
  expect(screen.container.querySelector('[data-slot="stat-value"][data-short]')).not.toBeNull();
  const heights = (container: Element): number[] =>
    [...container.querySelectorAll<HTMLElement>('[data-slot="chart"]')].map((chart) => chart.offsetHeight);
  const known = heights(screen.container);
  await screen.unmount();

  const app = (
    <DesignProvider design={design} timeZone="UTC">
      {charts}
    </DesignProvider>
  );
  const container = document.createElement('div');
  document.body.prepend(container);
  added.push(container);
  container.innerHTML = renderToString(app);
  for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
  container.querySelector<HTMLElement>('[data-slot="design-root"] > div, [data-design] > div')!.style.width = '400px';
  // Before any script has run, so that nothing below them moves.
  expect(heights(container)).toEqual(known);

  const root = hydrateRoot(container, app);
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
