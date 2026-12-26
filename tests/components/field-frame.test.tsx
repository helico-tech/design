import { NumberField, Select, Text, TextArea, TextField } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('FieldFrame in $id', (design) => {
  test('is the same box around every field with text in it', async () => {
    const screen = await renderIn(
      design,
      <>
        <TextField aria-label="Ship" suffix="knots" />
        <TextField aria-label="Find" type="search" />
        <NumberField aria-label="Speed" unit="km" />
        <TextArea aria-label="Note" showCount />
      </>,
    );
    expect(slots('field-frame').map((frame) => frame.dataset['kind'])).toEqual(['text', 'search', 'number', 'area']);
    // A press beside the text belongs to the field.
    await screen.getByText('knots').click();
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toHaveFocus();
    await screen.getByText('km').click();
    await expect.element(screen.getByRole('textbox', { name: 'Speed' })).toHaveFocus();
  });

  test('lets a long text grow and keeps the height of the others', async () => {
    const screen = await renderIn(design, <TextArea aria-label="Note" minRows={2} maxRows={20} />);
    const [frame] = slots('field-frame');
    const before = frame!.getBoundingClientRect().height;
    await userEvent.fill(screen.getByRole('textbox', { name: 'Note' }), '1\n2\n3\n4\n5\n6');
    expect(frame!.getBoundingClientRect().height).toBeGreaterThan(before * 2);
  });

  test.each(['ltr', 'rtl'] as const)('puts the caret at the side of the press: %s', async (direction) => {
    const screen = await renderIn(
      design,
      <TextField aria-label="Ship" prefix="MS" suffix="knots" defaultValue="Meridiaan" />,
      { direction },
    );
    const input = screen.getByRole('textbox').element() as HTMLInputElement;
    await userEvent.click(slot('text-field-prefix'));
    expect([document.activeElement, input.selectionStart]).toEqual([input, 0]);
    input.blur();
    await userEvent.click(slot('text-field-suffix'));
    expect([document.activeElement, input.selectionStart]).toEqual([input, 9]);
    // What people have selected stays selected.
    input.setSelectionRange(2, 5);
    await userEvent.click(slot('text-field-prefix'));
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 5]);
  });

  test('gives the focus to a field without a caret', async () => {
    const screen = await renderIn(design, <TextField aria-label="Mail" type="email" suffix="@" />);
    await userEvent.click(slot('text-field-suffix'));
    await expect.element(screen.getByRole('textbox')).toHaveFocus();
  });
});

describe.each(packagedDesigns)('The look `plain` in $id', (design) => {
  test('starts its words where the words around it start', async () => {
    await renderIn(
      design,
      <div style={{ width: 300, marginInline: 40 }}>
        <Text>Crossing</Text>
        <TextField aria-label="Ship" appearance="plain" size="lg" />
        <TextArea aria-label="Note" appearance="plain" />
        <NumberField aria-label="Speed" appearance="plain" />
        <div>
          <Select aria-label="Port" appearance="plain" items={[{ value: 'a', label: 'Aa' }]} defaultValue="a" />
        </div>
      </div>,
    );
    const left = slot('text').getBoundingClientRect().left;
    for (const name of ['text-field-input', 'text-area-input', 'number-field-input', 'select-value']) {
      const element = slot(name);
      const start = element.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(element).paddingLeft);
      expect(Math.abs(start - left), name).toBeLessThanOrEqual(0.5);
    }
  });

  test.each(['none', 'active'] as const)(
    'shows the focus and an error without moving its words, forced colours: %s',
    async (forcedColors) => {
      await commands.emulateMedia({ forcedColors });
      const looks = { rest: {}, focus: { 'data-look': 'focus' }, wrong: { invalid: true } } as const;
      await renderIn(
        design,
        <>
          {Object.entries(looks).map(([name, look]) => (
            <div key={name} data-testid={`field-${name}`} style={{ width: 200, padding: 12 }}>
              <TextField aria-label="Ship" appearance="plain" defaultValue="Ship" {...look} />
            </div>
          ))}
          {Object.entries(looks).map(([name, look]) => (
            <div key={name} data-testid={`select-${name}`} style={{ width: 200, padding: 12 }}>
              <Select
                aria-label="Port"
                appearance="plain"
                items={[{ value: 'a', label: 'Aa' }]}
                defaultValue="a"
                {...look}
              />
            </div>
          ))}
        </>,
      );
      for (const kind of ['field', 'select']) {
        const pictures: string[] = [];
        for (const name of Object.keys(looks))
          pictures.push(
            // oxlint-disable-next-line no-await-in-loop -- A browser takes one picture at a time.
            await page.screenshot({ element: page.getByTestId(`${kind}-${name}`), save: false }),
          );
        expect(new Set(pictures).size, kind).toBe(3);
      }
      const starts = slots('text-field-input').map((input) => input.getBoundingClientRect().left);
      expect(new Set(starts).size).toBe(1);
    },
  );
});
