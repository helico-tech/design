import {
  Button,
  Combobox,
  DesignProvider,
  Field,
  Form,
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  NumberField,
  Select,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const periods = [
  { value: 'month', label: 'per month' },
  { value: 'year', label: 'per year' },
];

describe.each(designs)('InputGroup in $id', (design) => {
  test('keeps a block addon above a textarea in a height-constrained group', async () => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <InputGroup>
          <InputGroupAddon placement="block">Instructions</InputGroupAddon>
          <TextArea aria-label="Note" minRows={2} />
        </InputGroup>
      </div>,
    );
    const frame = slot('field-frame');
    frame.style.height = '100px';
    const addon = slot('input-group-addon').getBoundingClientRect();
    const input = slot('text-area-input').getBoundingClientRect();
    expect(addon.bottom).toBeLessThanOrEqual(input.top + 1.5);
    expect(Math.abs(addon.left - input.left)).toBeLessThan(30);
  });
  test('is one box with the name of the field, and its words are the description', async () => {
    const screen = await renderIn(
      design,
      <Field label="Address" description="For the timetable.">
        <InputGroup>
          <InputGroupText>https://</InputGroupText>
          <TextField />
          <InputGroupText>.example</InputGroupText>
        </InputGroup>
      </Field>,
    );
    expect(slots('field-frame')).toHaveLength(1);
    const input = screen.getByRole('textbox', { name: 'Address', exact: true });
    await expect.element(input).toHaveAccessibleDescription('https:// .example For the timetable.');
    await screen.getByText('Address').click();
    await expect.element(input).toHaveFocus();
  });

  test('a press on the words goes to the input, and one on a button does not', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <InputGroup>
        <InputGroupText>€</InputGroupText>
        <TextField aria-label="Price" />
        <InputGroupAddon>
          <Button onClick={onClick}>Ask</Button>
        </InputGroupAddon>
      </InputGroup>,
    );
    await screen.getByText('€').click();
    const input = screen.getByRole('textbox', { name: 'Price' });
    await expect.element(input).toHaveFocus();
    await userEvent.keyboard('12');
    await expect.element(input).toHaveValue('12');
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Ask' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
    await expect.element(input).toHaveValue('12');
  });

  test('a choice beside the input has a name and a value of its own', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Price" name="price" required>
          <InputGroup>
            <NumberField />
            <InputGroupAddon>
              <Select aria-label="Period" name="period" items={periods} defaultValue="month" />
            </InputGroupAddon>
          </InputGroup>
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    const price = screen.getByRole('textbox', { name: 'Price' });
    const period = screen.getByRole('combobox', { name: 'Period' });
    await screen.getByRole('button', { name: 'Send' }).click();
    // What is missing is the price, and the period is right.
    await expect.element(price).toHaveFocus();
    await expect.element(price).toBeInvalid();
    await expect.element(period).not.toBeInvalid();
    await userEvent.keyboard('80');
    await period.click();
    await page.getByRole('option', { name: 'per year' }).click();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ price: 80, period: 'year' }]]);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.element(price).toHaveValue('');
    await expect.element(period).toHaveTextContent('per month');
  });

  test('takes each kind of field, without a second box', async () => {
    const screen = await renderIn(
      design,
      <>
        <InputGroup>
          <TextArea aria-label="Note" showCount />
          <InputGroupText>To all</InputGroupText>
        </InputGroup>
        <InputGroup>
          <NumberField aria-label="Load" unit="t" />
          <InputGroupText>per day</InputGroupText>
        </InputGroup>
        <InputGroup>
          <Combobox aria-label="Port" items={periods} />
          <InputGroupText>first</InputGroupText>
        </InputGroup>
      </>,
    );
    expect(slots('field-frame').map(({ dataset }) => dataset['kind'])).toEqual(['area', 'number', 'text']);
    expect(slots('number-field-stepper')).toHaveLength(0);
    await expect
      .element(screen.getByRole('textbox', { name: 'Note' }))
      .toHaveAccessibleDescription(/Characters: 0 To all/);
    await expect.element(screen.getByRole('textbox', { name: 'Load' })).toHaveAccessibleDescription('t per day');
    await expect.element(screen.getByRole('combobox', { name: 'Port' })).toHaveAccessibleDescription('first');
  });

  test('shows on its box what the field in it is, and blocks all of it at once', async () => {
    const draw = (disabled: boolean, wrong: boolean): React.ReactElement => (
      <InputGroup disabled={disabled}>
        <TextField aria-label="Price" defaultValue="12" invalid={wrong} readOnly={!wrong} />
        <InputGroupAddon>
          <Button>Ask</Button>
        </InputGroupAddon>
      </InputGroup>
    );
    const screen = await renderIn(design, draw(false, true));
    await expect.poll(() => slot('field-frame').dataset['invalid']).toBe('');
    expect(slot('field-frame').dataset['readonly']).toBeUndefined();
    await screen.unmount();
    const second = await renderIn(design, draw(true, false));
    await expect.poll(() => slot('field-frame').dataset['readonly']).toBe('');
    expect(slot('field-frame').dataset['disabled']).toBe('');
    await expect.element(second.getByRole('textbox')).toBeDisabled();
    await expect.element(second.getByRole('button', { name: 'Ask' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('describes in the order of the page, also with words that come later', async () => {
    function Later(): React.ReactElement {
      const [shown, setShown] = React.useState(false);
      return (
        <>
          <InputGroup>
            {shown ? <InputGroupText>about</InputGroupText> : null}
            <TextField aria-label="Price" />
            <InputGroupText>per month</InputGroupText>
          </InputGroup>
          <Button onClick={() => setShown(!shown)}>Change</Button>
        </>
      );
    }
    const screen = await renderIn(design, <Later />);
    const input = screen.getByRole('textbox', { name: 'Price' });
    await expect.element(input).toHaveAccessibleDescription('per month');
    await screen.getByRole('button', { name: 'Change' }).click();
    await expect.element(input).toHaveAccessibleDescription('about per month');
    await screen.getByRole('button', { name: 'Change' }).click();
    await expect.element(input).toHaveAccessibleDescription('per month');
  });

  test.each(['ltr', 'rtl'] as const)('leaves room to type on a phone, %s', async (direction) => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <InputGroup>
          <InputGroupText>Donaudampfschifffahrtsgesellschaft</InputGroupText>
          <TextField aria-label="Name" />
          <InputGroupAddon>
            <Button>Ask</Button>
          </InputGroupAddon>
        </InputGroup>
      </div>,
      { direction },
    );
    const frame = slot('field-frame').getBoundingClientRect();
    const input = slot('text-field-input').getBoundingClientRect();
    const words = slot('input-group-text').getBoundingClientRect();
    expect(input.width).toBeGreaterThan(40);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    expect(slot('input-group-addon').getBoundingClientRect().right).toBeLessThanOrEqual(frame.right + 1);
    if (direction === 'ltr') expect(words.right).toBeLessThanOrEqual(input.left + 1);
    else expect(words.left).toBeGreaterThanOrEqual(input.right - 1);
  });

  test('has its name and words in the HTML of a server', () => {
    const html = renderToString(
      <DesignProvider design={design}>
        <InputGroup>
          <InputGroupText>€</InputGroupText>
          <TextField aria-label="Price" defaultValue="12" />
        </InputGroup>
      </DesignProvider>,
    );
    expect(html).not.toContain('style=');
    expect(html.match(/data-slot="field-frame"/g)).toHaveLength(1);
  });

  test('describes in the new order when words change places', async () => {
    let turn = (): void => undefined;
    function Price(): React.ReactElement {
      const [words, setWords] = React.useState(['per month', 'excluding tax']);
      turn = () => setWords(words.toReversed());
      return (
        <InputGroup>
          <TextField aria-label="Price" />
          {words.map((text) => (
            <InputGroupText key={text}>{text}</InputGroupText>
          ))}
        </InputGroup>
      );
    }
    const screen = await renderIn(design, <Price />);
    const price = screen.getByRole('textbox', { name: 'Price' });
    await expect.element(price).toHaveAccessibleDescription('per month excluding tax');
    turn();
    await expect.element(price).toHaveAccessibleDescription('excluding tax per month');
  });
});
