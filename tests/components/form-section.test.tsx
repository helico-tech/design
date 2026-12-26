import {
  Button,
  Checkbox,
  Field,
  FormSection,
  NumberField,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  TextField,
} from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const middle = (element: Element): number => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

describe.each(designs)('FormSection in $id', (design) => {
  test('with columns puts short fields beside each other, and below each other where there is no room', async () => {
    const section = (
      <FormSection title="Address" layout="columns">
        <Field label="Quay">
          <TextField />
        </Field>
        <Field label="Port">
          <TextField />
        </Field>
      </FormSection>
    );
    const screen = await renderIn(design, <div style={{ width: 720 }}>{section}</div>);
    const tops = (): number[] => slots('field').map((field) => field.getBoundingClientRect().top);
    expect(tops()[0]).toBe(tops()[1]);
    expect(slots('field').map((field) => field.dataset['orientation'])).toEqual(['vertical', 'vertical']);
    await screen.unmount();
    await renderIn(design, <div style={{ width: 300 }}>{section}</div>);
    expect(tops()[0]).toBeLessThan(tops()[1]!);
  });

  test('with columns keeps the controls of a row on one line, and Tab in the order of reading', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 540 }}>
        <FormSection title="Papers" layout="columns" footer={<Button>Save</Button>}>
          <Field label="Name of the person as it is printed in the pass of the harbour office">
            <TextField />
          </Field>
          <Field label="Quay">
            <TextField />
          </Field>
          <Field label="Postcode" description="Of the quay." error="Four digits.">
            <TextField />
          </Field>
          <Field label="Town">
            <TextField />
          </Field>
          <Field label="Street">
            <TextField />
          </Field>
          <Field label="Night">
            <Checkbox />
          </Field>
        </FormSection>
      </div>,
    );
    const lines = slots('text-field-input').map(middle);
    expect(lines[0]).toBeCloseTo(lines[1]!, 0);
    expect(lines[2]).toBeCloseTo(lines[3]!, 0);
    // Nothing of a field lies on the field below it.
    expect(slot('field-error').getBoundingClientRect().bottom).toBeLessThanOrEqual(
      slots('field-label')[4]!.getBoundingClientRect().top,
    );
    const names: string[] = [];
    for (let index = 0; index < 7; index += 1) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await pressTab();
      const field = document.activeElement!.closest('[data-slot="field"]');
      names.push(field?.querySelector('[data-slot="field-label"]')?.textContent ?? 'other');
    }
    expect(names.map((name) => name.split(' ')[0])).toEqual([
      'Name',
      'Quay',
      'Postcode',
      'Town',
      'Street',
      'Night',
      'other',
    ]);
    await expect.element(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  });

  test('has its title as its name, first in the section', async () => {
    const screen = await renderIn(
      design,
      <FormSection title="Ship" description="On the ticket.">
        <Field label="Name">
          <TextField />
        </Field>
      </FormSection>,
    );
    await expect.element(screen.getByRole('region', { name: 'Ship' })).toBeVisible();
    expect(slot('form-section').firstElementChild).toBe(slot('form-section-header'));
  });
});

// A size and a place at the end of a row are the look of a real design.
describe.each(packagedDesigns)('The controls of a FormSection in $id', (design) => {
  test('ends every control of a row on one line', async () => {
    await renderIn(
      design,
      <div style={{ width: 720 }}>
        <FormSection title="Departure">
          <Field label="Night" orientation="horizontal">
            <Switch />
          </Field>
          <Field label="Port" orientation="horizontal">
            <Select items={ports} defaultValue="veldhaven" />
          </Field>
          <Field label="Length" orientation="horizontal">
            <NumberField defaultValue={42} />
          </Field>
          <Field label="Units" orientation="horizontal">
            <SegmentedControl items={ports} defaultValue="veldhaven" />
          </Field>
          <Field label="Load" orientation="horizontal">
            <Slider showValue />
          </Field>
        </FormSection>
      </div>,
    );
    const box = (name: string): DOMRect => slot(name).getBoundingClientRect();
    const [night, value, section] = [box('switch-track'), box('slider-value'), box('form-section')];
    // Without an edge of its own a select ends with its arrows.
    const { backgroundColor, borderInlineEndColor, borderInlineEndWidth } = getComputedStyle(slot('select-trigger'));
    const none = 'rgba(0, 0, 0, 0)';
    const hasEdge = backgroundColor !== none || (borderInlineEndWidth !== '0px' && borderInlineEndColor !== none);
    const select = hasEdge ? 'select-trigger' : 'select-icon';
    const wide = [select, 'number-field', 'slider'];
    if (design.options.formSection.fieldOrientation === 'horizontal') {
      for (const name of [...wide, 'segmented-control', 'slider-value'])
        expect(Math.abs(box(name).right - night.right), name).toBeLessThanOrEqual(1);
    } else {
      // A design with the names above the controls lets each begin on one line instead. Those that fill the row also end so.
      for (const name of [...wide, 'segmented-control'])
        expect(Math.abs(box(name).left - night.left), name).toBeLessThanOrEqual(1);
      for (const name of wide) expect(Math.abs(box(name).right - value.right), name).toBeLessThanOrEqual(1);
    }
    for (const name of [...wide, 'segmented-control']) expect(box(name).right, name).toBeLessThanOrEqual(section.right);
  });

  test('stand on one line in columns, also a box with its name beside it', async () => {
    await renderIn(
      design,
      <div style={{ width: 800 }}>
        <FormSection title="Papers" layout="columns">
          <Field label="Street">
            <TextField />
          </Field>
          <Field label="Night" description="With lights.">
            <Checkbox />
          </Field>
          <Field label="Crane">
            <Switch />
          </Field>
        </FormSection>
      </div>,
    );
    const line = middle(slot('text-field-input'));
    for (const name of ['checkbox-box', 'switch-track'])
      expect(Math.abs(middle(slot(name)) - line), name).toBeLessThan(2);
    // The help is as close to the name as in a field alone.
    const [, night] = slots('field-label').map((label) => label.getBoundingClientRect().bottom);
    const space = slot('field-description').getBoundingClientRect().top - night!;
    expect(space).toBeGreaterThanOrEqual(0);
    expect(space).toBeLessThan(3);
  });
});
