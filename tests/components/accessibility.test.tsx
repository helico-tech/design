import {
  Breadcrumbs,
  Button,
  Checkbox,
  CheckboxGroup,
  Dialog,
  DialogClose,
  type DesignProviderProps,
  Field,
  Fieldset,
  FormSection,
  IconButton,
  Item,
  ItemGroup,
  Label,
  NumberField,
  RadioGroup,
  SegmentedControl,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Slider,
  Stack,
  Switch,
  Text,
  TextArea,
  TextField,
  Toggle,
  ToggleGroup,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import { categoryNames } from '@helico-tech/ui/tokens';
import axe from 'axe-core';
import type * as React from 'react';
import { describe, expect, test } from 'vitest';
import { commands } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { reading } from '../support/new-parts';
import { plain } from '../support/plain-design';
import { renderIn, slot } from '../support/render';
import { dates } from '../support/date-parts';
import { fields } from '../support/field-parts';
import { work } from '../support/work-parts';

/**
 * The pages of the showcase are tested with the default settings, in `e2e`. This is one form with a bit of everything
 * under the settings that a person or an app can choose.
 */

const icon = <svg viewBox="0 0 24 24" />;
const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const plans = [
  { value: 'fast', label: 'Fast', description: 'More fuel.', icon },
  { value: 'slow', label: 'Slow', description: 'Two knots less.' },
  { value: 'none', label: 'None', disabled: true },
];
const views = [
  { value: 'list', label: 'List', icon },
  { value: 'map', label: 'Map', icon },
];
const marks = [
  { value: 0, label: 'Empty' },
  { value: 100, label: 'Full' },
];

/** The controls of a form in one of their states. */
const controls = (state: { disabled?: boolean; error?: string }): React.ReactElement => (
  <>
    <Field label="Notice" description="On the boards." {...state}>
      <TextArea defaultValue="Late" maxLength={80} showCount />
    </Field>
    <Field label="Speed" {...state}>
      <NumberField defaultValue={18} unit="kn" min={0} max={40} />
    </Field>
    <Field label="Load" {...state}>
      <Slider defaultValue={60} unit="%" showValue marks={marks} />
    </Field>
    <Field label="Tide" {...state}>
      <Slider defaultValue={[20, 60]} />
    </Field>
    <Field label="Night" description="After 23:00." {...state}>
      <Switch defaultChecked />
    </Field>
    <Field label="Dogs" {...state}>
      <Switch />
    </Field>
    <Field label="Goods" {...state}>
      <Checkbox defaultChecked />
    </Field>
    <Field label="Calls at" {...state}>
      <CheckboxGroup items={ports} selectAll defaultValue={['veldhaven']} />
    </Field>
    <Field label="Home port" {...state}>
      <RadioGroup items={ports} defaultValue="sundholm" />
    </Field>
    <Field label="Plan" {...state}>
      <RadioGroup appearance="card" items={plans} defaultValue="slow" />
    </Field>
    <Field label="Extras" {...state}>
      <CheckboxGroup appearance="card" items={plans} defaultValue={['fast']} />
    </Field>
    <Field label="View" {...state}>
      <SegmentedControl items={views} />
    </Field>
  </>
);

const everything = (
  <Stack>
    <Breadcrumbs items={[{ label: 'Fleet', href: '#fleet' }, { label: 'Tij' }]} />
    <Toolbar label="Ship" display="label">
      <ToolbarButton icon={icon}>Edit</ToolbarButton>
      <ToolbarButton icon={icon} pressed>
        Follow
      </ToolbarButton>
      <ToolbarButton icon={icon} primary>
        Add
      </ToolbarButton>
    </Toolbar>
    <Sidebar label="Main">
      <SidebarSection title="Harbours" collapsible>
        <SidebarItem href="#a" icon={icon} selected badge={6}>
          Departures
        </SidebarItem>
        <SidebarItem href="#b">Ships</SidebarItem>
        <SidebarItem href="#c" icon={icon} tone="warning" badge="+35">
          17:40 Sundholm
        </SidebarItem>
        <SidebarItem href="#d" icon={icon} tone="danger" struck="Cancelled">
          19:05 Kråkvik
        </SidebarItem>
      </SidebarSection>
    </Sidebar>
    <FormSection
      title="Ship"
      description="Shown to passengers."
      footer={
        <>
          <Button>Cancel</Button>
          <Button variant="primary">Save</Button>
          <Button variant="primary" tone="danger">
            Remove
          </Button>
          <Button variant="ghost">More</Button>
        </>
      }
    >
      <Field label="Name" description="As painted on the bow." required>
        <TextField placeholder="Tij" />
      </Field>
      <Field label="Port" error="Choose a port that is open.">
        <Select items={ports} defaultValue="sundholm" />
      </Field>
    </FormSection>
    <FormSection title="Crossing">{controls({})}</FormSection>
    <FormSection title="Crossing that is wrong">{controls({ error: 'Not this one.' })}</FormSection>
    <FormSection title="Crossing that has left">{controls({ disabled: true })}</FormSection>
    <Fieldset legend="Address" description="For the papers." error="Not in the harbour.">
      <Label htmlFor="quay">Quay</Label>
      <TextField id="quay" />
      <Checkbox label="Keep it" description="For the next time." />
      <Switch label="Send it" description="By mail." readOnly />
    </Fieldset>
    <Fieldset legend="Papers" layout="joined">
      <Field label="Number">
        <TextField placeholder="Number" />
      </Field>
      <Field label="Port of the papers">
        <Select items={ports} placeholder="Port" />
      </Field>
    </Fieldset>
    <Toggle icon={icon} label="Pin" defaultPressed />
    <Toggle icon={icon} label="Sound" showLabel />
    <ToggleGroup label="Boards" items={views} multiple defaultValue={['map']} />
    <SegmentedControl aria-label="Boards to see" items={views} showLabels />
    <ItemGroup title="Crossings" variant="outline">
      <Item
        media={<Checkbox aria-label="Choose 17:40" />}
        title="17:40 Sundholm"
        description="Berth 4"
        meta="Today"
        actions={<IconButton size="sm" icon={icon} label="More about 17:40" />}
        onClick={() => undefined}
        selected
      />
      <Item media={icon} title="19:05 Kråkvik" href="#1905" />
    </ItemGroup>
    <Text variant="heading">Status</Text>
    <Text tone="secondary">Leaves at 23:10</Text>
    {(['accent', 'success', 'warning', 'danger'] as const).map((tone) => (
      <Text key={tone} tone={tone}>
        {tone}
      </Text>
    ))}
    <IconButton icon={icon} label="Search" pressed />
  </Stack>
);

async function problems(options: axe.RunOptions = {}): Promise<string[]> {
  const { violations } = await axe.run(document.body, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'],
    ...options,
  });
  return violations.flatMap(({ id, nodes }) =>
    nodes
      // Base UI gives its invisible focus guards a role in Safari only, because VoiceOver would step over them.
      .filter(({ html }) => !html.includes('data-base-ui-focus-guard'))
      .map(({ html, failureSummary }) => `${id}: ${html}\n${failureSummary ?? ''}`),
  );
}

const settings: [name: string, props: Omit<DesignProviderProps, 'children' | 'design'>][] = [
  ['compact', { density: 'compact' }],
  ['relaxed and right to left', { density: 'relaxed', direction: 'rtl' }],
  ['without transparency', { transparency: 'reduced' }],
  ...categoryNames.map((accent): [string, DesignProviderProps] => [`accent ${accent}`, { accent }]),
];

describe.each(packagedDesigns)('$id has no accessibility problems that a machine can find', (design) => {
  describe.each(['light', 'dark'] as const)('%s', (scheme) => {
    test.each(settings)('%s', async (_, props) => {
      await renderIn(design, everything, { scheme, ...props });
      expect(await problems()).toEqual([]);
    });

    test('more contrast', async () => {
      await commands.emulateMedia({ contrast: 'more' });
      expect(matchMedia('(prefers-contrast: more)').matches).toBe(true);
      await renderIn(design, everything, { scheme });
      expect(await problems()).toEqual([]);
    });
  });
});

test.each(designs)('the structure alone is right, in a dialog too, in $id', async (design) => {
  await renderIn(
    design,
    <Dialog
      title="Edit ship"
      description="Changes are saved at once."
      defaultOpen
      footer={<DialogClose>Done</DialogClose>}
    >
      {everything}
      {reading}
      {work}
      {fields}
      {dates}
    </Dialog>,
  );
  await expect.poll(() => slot('dialog').contains(document.activeElement)).toBe(true);
  // Colours and sizes are the work of a design, and the plain one has none that people should use.
  const rules: axe.RuleObject =
    design === plain ? { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } } : {};
  expect(await problems({ rules })).toEqual([]);
});
