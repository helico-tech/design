import {
  Breadcrumbs,
  Button,
  Dialog,
  DialogClose,
  type DesignProviderProps,
  Field,
  FormSection,
  IconButton,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Stack,
  Text,
  TextField,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import { categoryNames } from '@helico-tech/ui/tokens';
import axe from 'axe-core';
import { describe, expect, test } from 'vitest';
import { commands } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { plain } from '../support/plain-design';
import { renderIn, slot } from '../support/render';

/**
 * The pages of the showcase are tested with the default settings, in `e2e`. This is one form with a bit of everything
 * under the settings that a person or an app can choose.
 */

const icon = <svg viewBox="0 0 24 24" />;
const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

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
    </Dialog>,
  );
  await expect.poll(() => slot('dialog').contains(document.activeElement)).toBe(true);
  // Colours and sizes are the work of a design, and the plain one has none that people should use.
  const rules: axe.RuleObject =
    design === plain ? { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } } : {};
  expect(await problems({ rules })).toEqual([]);
});
