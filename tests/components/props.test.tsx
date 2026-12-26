import {
  Checkbox,
  CheckboxGroup,
  type ChoiceOption,
  ControlSizeProvider,
  Dialog,
  Field,
  Fieldset,
  Label,
  NumberField,
  RadioGroup,
  SegmentedControl,
  Slider,
  Switch,
  TextArea,
  Toggle,
  ToggleGroup,
} from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

/**
 * Each prop with another value than its default, and what must arrive. Passing a prop on is one word that is easy to lose,
 * and nothing else in the tests would notice.
 */

const icon = <svg viewBox="0 0 24 24" />;
const ports = [
  { value: 'veldhaven', label: 'Veldhaven', icon },
  { value: 'sundholm', label: 'Sundholm', disabled: true, icon },
] as const satisfies readonly ChoiceOption[];

const describedBy = <p id="hint">A hint</p>;
const tell = vi.fn();
const ref = vi.fn();
const role = (name: string): HTMLElement => {
  const native = { textbox: 'input[type="text"], textarea', slider: 'input[type="range"]' }[name];
  return document.querySelector<HTMLElement>(`[role="${name}"]${native ? `, ${native}` : ''}`)!;
};
const press = async (keys: string): Promise<void> => {
  role('textbox').focus();
  await userEvent.keyboard(keys);
};
const small = (child: React.ReactElement): React.ReactElement => (
  <ControlSizeProvider size="xs">{child}</ControlSizeProvider>
);
/** A field that says everything a control must take over. */
const demanding = (child: React.ReactElement): React.ReactElement => (
  <Field label="Outside" name="outside" required description="Help">
    {child}
  </Field>
);
const off = (child: React.ReactElement): React.ReactElement => (
  <Field label="Outside" disabled>
    {child}
  </Field>
);

const cases: [name: string, element: React.ReactElement, check: () => Promise<void> | void][] = [
  // NumberField
  [
    'NumberField step',
    <NumberField key="" aria-label="A" defaultValue={10} step={5} onValueChange={tell} />,
    async () => {
      await press('{ArrowUp}');
      expect(tell.mock.calls).toEqual([[15]]);
    },
  ],
  [
    'NumberField smallStep and largeStep',
    <NumberField key="" aria-label="A" defaultValue={10} smallStep={0.5} largeStep={100} onValueChange={tell} />,
    async () => {
      await press('{Alt>}{ArrowUp}{/Alt}');
      await press('{Shift>}{ArrowUp}{/Shift}');
      expect(tell.mock.calls).toEqual([[10.5], [110.5]]);
    },
  ],
  [
    'NumberField ref',
    <NumberField key="" aria-label="A" ref={ref} />,
    () => expect(ref).toHaveBeenCalledWith(role('textbox')),
  ],
  [
    'NumberField invalid',
    <NumberField key="" aria-label="A" invalid />,
    () => {
      expect(role('textbox').getAttribute('aria-invalid')).toBe('true');
      expect(slot('field-frame').dataset['invalid']).toBe('');
    },
  ],
  [
    'NumberField form',
    <>
      <form id="far" />
      <NumberField aria-label="A" form="far" name="a" defaultValue={4} />
    </>,
    () => expect(new FormData(document.querySelector<HTMLFormElement>('#far')!).get('a')).toBe('4'),
  ],
  [
    'NumberField in a Field',
    demanding(<NumberField key="" />),
    () => {
      expect((role('textbox') as HTMLInputElement).required).toBe(true);
      expect(document.querySelector<HTMLInputElement>('input[name="outside"]')!.required).toBe(true);
    },
  ],
  [
    'NumberField that is read-only takes no sum',
    <NumberField key="" aria-label="A" expression readOnly defaultValue={4} onValueChange={tell} />,
    async () => {
      await press('+1{Enter}');
      expect((role('textbox') as HTMLInputElement).value).toBe('4');
      expect(tell).not.toHaveBeenCalled();
    },
  ],
  [
    'NumberField ends a sum when people press its short name',
    <NumberField key="" aria-label="A" expression scrubLabel="W" defaultValue={4} onValueChange={tell} />,
    async () => {
      await press('*2');
      await userEvent.click(slot('number-field-scrub'));
      expect(tell.mock.calls).toEqual([[8]]);
    },
  ],
  // TextArea
  [
    'TextArea ref, description and invalid',
    <>
      {describedBy}
      <TextArea aria-label="A" ref={ref} aria-describedby="hint" invalid showCount />
    </>,
    () => {
      expect(ref).toHaveBeenCalledWith(role('textbox'));
      expect(role('textbox').getAttribute('aria-invalid')).toBe('true');
      expect(role('textbox').getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
      expect(role('textbox').getAttribute('aria-describedby')).toMatch(/^hint /);
    },
  ],
  // Slider
  [
    'Slider format, locale and unit',
    <Slider
      key=""
      aria-label="A"
      defaultValue={1.5}
      max={2}
      step={0.5}
      locale="nl-NL"
      format={{ minimumFractionDigits: 2 }}
      unit="ton"
      showValue
    />,
    () => {
      expect(role('slider').getAttribute('aria-valuetext')).toBe('1,50 ton');
      expect(slot('slider-value').textContent).toBe('1,50 ton');
    },
  ],
  [
    'Slider with a percentage',
    <Slider key="" aria-label="A" max={1} format={{ style: 'percent' }} defaultValue={0.5} onValueChange={tell} />,
    async () => {
      role('slider').focus();
      await userEvent.keyboard('{ArrowRight}{Shift>}{ArrowRight}{/Shift}');
      expect(tell.mock.calls).toEqual([[0.51], [0.61]]);
    },
  ],
  [
    'Slider marks that do not start at 0',
    <Slider
      key=""
      aria-label="A"
      min={10}
      max={20}
      step={5}
      defaultValue={15}
      marks={[{ value: 10 }, { value: 15, label: 'Half' }, { value: 20 }]}
    />,
    () => {
      const middle = (element: Element): number => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      };
      expect(Math.abs(middle(slots('slider-mark')[1]!) - middle(slot('slider-thumb')))).toBeLessThanOrEqual(1);
      expect(slot('slider-marks').getAttribute('aria-hidden')).toBe('true');
      expect(role('slider').getAttribute('aria-valuetext')).toBe('Half');
      // A strict content policy blocks it.
      expect(document.querySelector('[data-slot="slider"] script')).toBeNull();
    },
  ],
  [
    'Slider with two ends in a Field',
    demanding(<Slider key="" defaultValue={[20, 60]} />),
    () => {
      const names = [...document.querySelectorAll('input[type="range"]')].map((one) => one.getAttribute('aria-label'));
      expect(names).toEqual(['Outside, start', 'Outside, end']);
    },
  ],
  // Choices
  [
    'RadioGroup invalid, size and a disabled option',
    small(<RadioGroup key="" aria-label="A" items={ports} invalid />),
    () => {
      expect(role('radiogroup').getAttribute('aria-invalid')).toBe('true');
      expect(slot('radio-group').dataset['size']).toBe('sm');
      expect(slots('radio-option').map((one) => one.dataset['disabled'])).toEqual([undefined, '']);
    },
  ],
  [
    'RadioGroup never gives the app nothing',
    <form key="">
      <RadioGroup aria-label="A" items={ports} value="veldhaven" defaultValue={null} onValueChange={tell} />
    </form>,
    async () => {
      document.querySelector('form')!.reset();
      await expect.poll(() => slots('radio-dot')[0]!.dataset['checked']).toBe('');
      expect(tell).not.toHaveBeenCalled();
    },
  ],
  [
    'CheckboxGroup does not send its box for all of them',
    <form key="">
      <CheckboxGroup
        aria-label="A"
        name="a"
        items={ports}
        defaultValue={['veldhaven', 'sundholm']}
        selectAll
        size="sm"
      />
    </form>,
    () => {
      // The browser never sends a disabled one.
      expect(new FormData(document.querySelector('form')!).getAll('a')).toEqual(['veldhaven']);
      expect(slots('checkbox').map((one) => one.dataset['size'])).toEqual(['sm', 'sm', 'sm']);
    },
  ],
  [
    'Checkbox with words of its own is no part of the label of its Field',
    demanding(<Checkbox key="" label="Own" />),
    () => {
      expect(slot('field').dataset['control']).toBe('group');
      expect(slot('field-label').tagName).toBe('DIV');
    },
  ],
  [
    'Switch in a disabled Field',
    off(<Switch key="" />),
    () => {
      expect(slot('switch').dataset['disabled']).toBe('');
      expect(slot('switch-track').dataset['disabled']).toBe('');
    },
  ],
  // Pressed and segments
  [
    'SegmentedControl in a very small place',
    small(<SegmentedControl key="" aria-label="A" items={ports} />),
    () => expect(slot('segmented-control').dataset['size']).toBe('sm'),
  ],
  [
    'SegmentedControl on a page with another scale',
    <div key="" style={{ width: 400, transform: 'scale(1.5)', transformOrigin: '0 0' }}>
      <SegmentedControl aria-label="A" items={ports} showLabels defaultValue="veldhaven" />
    </div>,
    () => {
      const segment = slots('segment')[0]!.getBoundingClientRect();
      const thumb = slot('segmented-control-thumb').getBoundingClientRect();
      expect(Math.abs(segment.left - thumb.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(segment.width - thumb.width)).toBeLessThanOrEqual(1);
    },
  ],
  [
    'ToggleGroup size and variant reach its toggles',
    <ToggleGroup key="" label="A" items={ports} size="lg" variant="ghost" />,
    () => {
      for (const one of [slot('toggle-group'), ...slots('toggle')]) {
        expect(one.dataset).toMatchObject({ size: 'lg', variant: 'ghost' });
      }
    },
  ],
  [
    'ToggleGroup and Toggle in a disabled Fieldset',
    <Fieldset key="" legend="Off" disabled>
      <ToggleGroup label="A" items={ports} />
      <Toggle label="B" />
    </Fieldset>,
    () => {
      expect(slot('toggle-group').dataset['disabled']).toBe('');
      expect(slots('toggle').map((one) => one.dataset['disabled'])).toEqual(['', '', '']);
    },
  ],
  // Around them
  [
    'Label that is disabled',
    <Label key="" htmlFor="a" disabled>
      A
    </Label>,
    () => expect(slot('label').dataset['disabled']).toBe(''),
  ],
  [
    'A dialog does not take its names from the fieldset that it opened from',
    <Fieldset key="" legend="Outside">
      <Dialog title="Inside" defaultOpen>
        <CheckboxGroup aria-describedby="none" items={ports} />
      </Dialog>
    </Fieldset>,
    () => expect(slot('checkbox-group').getAttribute('aria-labelledby')).toBeNull(),
  ],
];

describe.each(designs)('Every prop arrives in $id', (design) => {
  test.each(cases)('%s', async (_, element, check) => {
    tell.mockClear();
    ref.mockClear();
    await renderIn(design, element);
    await check();
  });
});

test.each(packagedDesigns)('numbers that change have digits of one width in $id', async (design) => {
  await renderIn(
    design,
    <>
      <NumberField aria-label="A" defaultValue={18} />
      <Slider aria-label="A" showValue />
      <TextArea aria-label="A" showCount />
    </>,
  );
  for (const name of ['number-field-input', 'slider-value', 'text-area-count'])
    expect(getComputedStyle(slot(name)).fontVariantNumeric, name).toBe('tabular-nums');
});
