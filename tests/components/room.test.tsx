import {
  Button,
  Checkbox,
  type ChoiceOption,
  Field,
  FormSection,
  IconButton,
  NumberField,
  RadioGroup,
  SegmentedControl,
  Select,
  Slider,
  Stack,
  Switch,
  TextField,
  ToggleGroup,
} from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

/** How controls share the room of a page: as wide as they need, and never wider than there is. */

const icon = <svg viewBox="0 0 24 24" />;
const letters: ChoiceOption[] = ['Bold', 'Italic', 'Underline'].map((label) => ({ value: label, label, icon }));
const days = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'].map((label) => ({
  value: label,
  label,
}));
const long = 'Höchstgeschwindigkeit im Hafen und auf dem offenen Meer';

const widthOf = (element: Element): number => element.getBoundingClientRect().width;

describe.each(designs)('Room in $id', (design) => {
  test('a group of buttons in a list is as wide as its buttons', async () => {
    await renderIn(
      design,
      <div style={{ width: 700 }}>
        <Stack>
          <ToggleGroup label="Style" items={letters} />
          <SegmentedControl aria-label="View" items={letters} />
          <SegmentedControl aria-label="Wide" items={letters} fullWidth />
        </Stack>
      </div>,
    );
    const [view, wide] = slots('segmented-control');
    expect(widthOf(slot('toggle-group'))).toBeLessThan(200);
    expect(widthOf(view!)).toBeLessThan(200);
    expect(widthOf(wide!)).toBe(700);
  });

  test.each(['secondary', 'ghost'] as const)('many words fit a phone, %s', async (variant) => {
    await renderIn(
      design,
      <div style={{ width: 358 }}>
        <Stack>
          <ToggleGroup label="Days" items={days} variant={variant} />
        </Stack>
      </div>,
    );
    const group = slot('toggle-group').getBoundingClientRect();
    expect(group.width).toBeLessThanOrEqual(358);
    for (const toggle of slots('toggle')) {
      const box = toggle.getBoundingClientRect();
      expect(box.right, toggle.textContent).toBeLessThanOrEqual(group.right + 1);
      expect(box.width, toggle.textContent).toBeGreaterThan(20);
    }
  });

  test('the words of a choice break between words, and a word only when it alone has no room', async () => {
    const words = [{ value: 'free', label: 'Keep one lane free' }];
    const name = 'A'.repeat(43);
    const screen = await renderIn(
      design,
      <>
        <div style={{ display: 'flex', width: 160 }}>
          <Checkbox label="Keep one lane free" />
          <span style={{ flex: 'none', width: 150 }} />
        </div>
        <div style={{ display: 'flex', width: 160 }}>
          <RadioGroup aria-label="Lane" items={words} />
          <span style={{ flex: 'none', width: 150 }} />
        </div>
        <div style={{ display: 'flex', width: 160 }}>
          <Switch label="Keep one lane free" />
          <span style={{ flex: 'none', width: 150 }} />
        </div>
        <div style={{ width: 160 }}>
          <Checkbox label={name} />
        </div>
      </>,
    );
    for (const part of ['checkbox-label', 'radio-option-label', 'switch-label']) {
      const range = document.createRange();
      range.selectNodeContents(slots(part)[0]!);
      // Four words, so four lines at most.
      expect(new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size, part).toBeLessThanOrEqual(4);
    }
    const alone = screen.getByText(name).element().getBoundingClientRect();
    expect(alone.width).toBeLessThanOrEqual(160);
    expect(alone.height).toBeGreaterThan(30);
  });

  test('a segment with only an icon says its name in a tooltip', async () => {
    await renderIn(design, <SegmentedControl aria-label="View" items={letters} />);
    await pressTab();
    await expect.poll(() => slots('tooltip').map((tooltip) => tooltip.textContent)).toEqual(['Bold']);
  });
});

describe.each(packagedDesigns)('Room in the look of $id', (design) => {
  test.each([320, 390])('a long name leaves the control on the screen, %s px', async (width) => {
    await renderIn(
      design,
      <div style={{ width: width - 32 }}>
        <FormSection title="Departure">
          <Field label={long}>
            <NumberField defaultValue={12000} unit="km/h" />
          </Field>
          <Field label={long}>
            <Switch />
          </Field>
          <Field label={long}>
            <SegmentedControl items={days.slice(0, 2)} />
          </Field>
          <Field label={long}>
            <Select items={days} defaultValue="Montag" />
          </Field>
          <Field label={long}>
            <TextField defaultValue="PH" />
          </Field>
          <Field label={long}>
            <Slider showValue />
          </Field>
        </FormSection>
      </div>,
    );
    const { right } = slot('form-section').parentElement!.getBoundingClientRect();
    for (const name of ['switch-track', 'segmented-control', 'select-trigger', 'field-frame', 'slider']) {
      for (const part of slots(name)) {
        const box = part.getBoundingClientRect();
        expect(box.right, name).toBeLessThanOrEqual(right);
        expect(box.width, name).toBeGreaterThan(24);
      }
    }
    const input = slot('number-field-input') as HTMLInputElement;
    // `scrollWidth` is in whole pixels, and WebKit rounds it up: 47 for a number that fits in 46.6.
    const looks = getComputedStyle(input);
    const number = document.createElement('span');
    number.textContent = input.value;
    Object.assign(number.style, { position: 'absolute', whiteSpace: 'pre' });
    // One by one: `font` is empty when the digits are all as wide as each other.
    for (const name of looks)
      if (/^(font|letter|text-rendering|-webkit-font)/.test(name))
        number.style.setProperty(name, looks.getPropertyValue(name));
    document.body.append(number);
    expect(getComputedStyle(number).fontFamily).toBe(looks.fontFamily);
    expect(getComputedStyle(number).fontSize).toBe(looks.fontSize);
    const wide = number.getBoundingClientRect().width;
    number.remove();
    const room =
      input.getBoundingClientRect().width -
      Number.parseFloat(looks.paddingLeft) -
      Number.parseFloat(looks.paddingRight);
    expect(wide).toBeGreaterThan(20);
    // The input is as wide as its number, to a small part of a pixel.
    expect(wide, 'the whole number').toBeLessThanOrEqual(room + 0.02);
    const unit = slot('number-field-unit').getBoundingClientRect();
    const stepper = document.querySelector('[data-slot="number-field-increase"]')?.getBoundingClientRect();
    expect(unit.width).toBeGreaterThan(20);
    if (stepper?.width) expect(unit.right).toBeLessThanOrEqual(stepper.left);
  });

  test.each(['xs', 'sm', 'md', 'lg'] as const)('buttons of size %s stand on one line in a row', async (size) => {
    await renderIn(
      design,
      <Stack direction="row" align="baseline">
        <Button size={size}>Save</Button>
        <IconButton size={size} label="Print" icon={icon} />
        <ToggleGroup label="Style" size={size} items={letters} />
        <Select aria-label="Day" size={size} items={days} defaultValue="Montag" />
      </Stack>,
    );
    const middle = (name: string): number => {
      const { top, height } = slot(name).getBoundingClientRect();
      return top + height / 2;
    };
    for (const name of ['icon-button', 'toggle-group', 'select-trigger'])
      expect(Math.abs(middle(name) - middle('button')), name).toBeLessThanOrEqual(0.5);
  });

  test('two cards side by side have their descriptions on one line', async () => {
    const decks = [
      { value: 'car', label: 'Car deck', description: 'Lower deck, close to the ramp and to the stairs of the crew.' },
      { value: 'truck', label: 'Truck deck', description: 'Forty tonnes.' },
    ];
    await renderIn(
      design,
      <div style={{ width: 360 }}>
        <RadioGroup aria-label="Deck" appearance="card" orientation="horizontal" items={decks} />
      </div>,
    );
    const [first, second] = slots('radio-option-description').map((one) => one.getBoundingClientRect().top);
    expect(Math.abs(first! - second!)).toBeLessThanOrEqual(0.5);
  });
});
