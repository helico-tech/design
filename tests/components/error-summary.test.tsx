import {
  Accordion,
  Button,
  Checkbox,
  Collapsible,
  ErrorSummary,
  Field,
  Form,
  Select,
  Tabs,
  TextField,
} from '@helico-tech/ui';
import { Listbox } from '@helico-tech/ui/list';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const summary = (): HTMLElement => slot('error-summary');
const lines = (): (string | null)[] => slots('error-summary-item').map((item) => item.textContent);
const send = (): Promise<void> => page.getByRole('button', { name: 'Send' }).click();
const follow = (name: RegExp): Promise<void> => page.getByRole('link', { name }).click();

describe.each(designs)('ErrorSummary in $id', (design) => {
  test('takes the focus after a submit that failed, and lists the fields by itself', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={onFormSubmit}>
        <ErrorSummary title="Not yet" />
        <Field label="Ship" name="ship" required>
          <TextField />
        </Field>
        <Field label="Code" name="code" validate={(value) => (value === 'x' ? 'Use four letters' : null)}>
          <TextField defaultValue="x" />
        </Field>
        <Field label="Note" name="note">
          <TextField />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    expect(summary().hidden).toBe(true);
    const ship = screen.getByRole('textbox', { name: 'Ship' });
    await ship.click();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(summary());
    await expect.element(screen.getByRole('group', { name: 'Not yet' })).toBeVisible();
    expect(lines()).toHaveLength(2);
    expect(lines()[0]).toMatch(/^Ship: ./);
    expect(lines()[1]).toBe('Code: Use four letters');

    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.element(ship).toHaveFocus();
    // What is right now gets a mark, and the page stays where it is.
    await userEvent.keyboard('Mette');
    await expect
      .poll(() => slots('error-summary-item').map((item) => 'complete' in item.dataset))
      .toEqual([true, false]);
    expect(lines()[0]).toMatch(/, done$/);
    expect(document.activeElement).toBe(ship.element());

    await send();
    await expect.poll(lines).toEqual(['Code: Use four letters']);
    expect(document.activeElement).toBe(summary());
    await follow(/Code/);
    await userEvent.keyboard('{End}yz');
    await expect.poll(() => summary().hidden).toBe(true);
    await send();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
    expect(summary().hidden).toBe(true);
  });

  test('goes away with a reset', async () => {
    await renderIn(
      design,
      <Form>
        <ErrorSummary />
        <Field label="Ship" name="ship" required>
          <TextField />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    await send();
    await expect.poll(() => summary().hidden).toBe(false);
    await page.getByRole('button', { name: 'Again' }).click();
    await expect.poll(() => summary().hidden).toBe(true);
  });

  test('opens the closed part that a field is in', async () => {
    await renderIn(
      design,
      <Form>
        <ErrorSummary />
        <Collapsible title="Cargo">
          <Accordion
            items={[
              {
                value: 'w',
                title: 'Weight',
                content: (
                  <Field label="Tonnes" name="tonnes" required>
                    <TextField />
                  </Field>
                ),
              },
            ]}
          />
        </Collapsible>
        <Tabs
          label="Parts"
          keepMounted
          items={[
            { value: 'a', label: 'First', panel: 'Words' },
            {
              value: 'b',
              label: 'Second',
              panel: (
                <Field label="Quay" name="quay" required>
                  <Select items={[{ value: '1', label: 'Quay 1' }]} />
                </Field>
              ),
            },
          ]}
        />
        <details>
          <summary>Rules</summary>
          <Field label="I know the rules" name="rules" required>
            <Checkbox />
          </Field>
        </details>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await send();
    await expect.poll(() => slots('error-summary-item').length).toBe(3);
    await follow(/^Tonnes/);
    await expect.element(page.getByRole('textbox', { name: 'Tonnes' })).toHaveFocus();
    await expect.element(page.getByRole('textbox', { name: 'Tonnes' })).toBeVisible();
    await userEvent.keyboard('12');
    await expect.element(page.getByRole('textbox', { name: 'Tonnes' })).toHaveValue('12');
    await follow(/^Quay/);
    await expect.element(page.getByRole('combobox', { name: 'Quay' })).toHaveFocus();
    await follow(/^I know/);
    await expect.element(page.getByRole('checkbox', { name: 'I know the rules' })).toHaveFocus();
  });

  test('also lists what a server said, when its answer comes', async () => {
    let answer: (errors: Record<string, string>) => void = () => undefined;
    function Remote(): React.ReactElement {
      const [errors, setErrors] = React.useState<Record<string, string>>();
      answer = setErrors;
      return (
        <Form errors={errors} onSubmit={(event) => event.preventDefault()}>
          <ErrorSummary />
          <Field label="Ship" name="ship">
            <TextField />
          </Field>
          <Button type="submit">Send</Button>
        </Form>
      );
    }
    await renderIn(design, <Remote />);
    await send();
    await settle();
    expect(summary().hidden).toBe(true);
    answer({ ship: 'No ship has this name' });
    await expect.poll(lines).toEqual(['Ship: No ship has this name']);
    await expect.poll(() => document.activeElement).toBe(summary());
  });

  test('shows the errors of an app, and finds each field by its name or id', async () => {
    function Own(): React.ReactElement {
      const [errors, setErrors] = React.useState<React.ComponentProps<typeof ErrorSummary>['errors']>([]);
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setErrors([
              { field: 'ship', label: 'Ship', message: 'Who?' },
              { field: 'own-id', message: 'When does it come?' },
              { message: 'We are closed.' },
            ]);
          }}
        >
          <ErrorSummary errors={errors} />
          <Field label="Ship" name="ship">
            <TextField />
          </Field>
          <TextField id="own-id" aria-label="Time" />
          <Button type="submit">Send</Button>
        </form>
      );
    }
    const screen = await renderIn(design, <Own />);
    await send();
    await expect.poll(() => document.activeElement).toBe(summary());
    expect(lines()).toEqual(['Ship: Who?', 'When does it come?', 'We are closed.']);
    expect(screen.getByRole('link').elements()).toHaveLength(2);
    await follow(/Who/);
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toHaveFocus();
    await follow(/When/);
    await expect.element(screen.getByRole('textbox', { name: 'Time' })).toHaveFocus();
    // The same errors again: people sent it again.
    await send();
    await expect.poll(() => document.activeElement).toBe(summary());
  });

  test('does not take the focus when the page comes with errors, and fits a phone', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <ErrorSummary errors={[{ field: 'x', label: 'Name', message: 'a'.repeat(90) }]} />
      </div>,
      { direction: 'rtl' },
    );
    await settle();
    expect(document.activeElement).toBe(document.body);
    expect(summary().hidden).toBe(false);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  test('lists the errors that a page comes with, and leaves the focus where it is', async () => {
    const errors = { ship: 'No ship has this name' };
    await renderIn(
      design,
      <Form errors={errors}>
        <ErrorSummary />
        <Field label="Ship" name="ship">
          <TextField />
        </Field>
      </Form>,
    );
    await expect.poll(lines).toEqual(['Ship: No ship has this name']);
    expect(summary().hidden).toBe(false);
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  test('goes to the options of a list, and not to the field that searches in it', async () => {
    await renderIn(
      design,
      <Form>
        <ErrorSummary />
        <Field label="Quay" name="quay" required>
          <Listbox searchable items={[{ value: '1', label: 'Quay 1' }]} />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await send();
    await expect.poll(lines).toHaveLength(1);
    await follow(/^Quay/);
    await expect.element(page.getByRole('option', { name: 'Quay 1' })).toHaveFocus();
  });

  test('forgets a field that is gone', async () => {
    let show: (fields: readonly string[]) => void = () => undefined;
    function Parts(): React.ReactElement {
      const [fields, setFields] = React.useState<readonly string[]>(['Ship', 'Quay']);
      show = setFields;
      return (
        <Form>
          <ErrorSummary />
          {fields.map((label) => (
            <Field key={label} label={label} name={label} required>
              <TextField />
            </Field>
          ))}
          <Button type="submit">Send</Button>
        </Form>
      );
    }
    await renderIn(design, <Parts />);
    await send();
    await expect.poll(lines).toHaveLength(2);
    show(['Quay']);
    await expect.poll(lines).toHaveLength(1);
    expect(lines()[0]).toMatch(/^Quay/);
    await follow(/^Quay/);
    await expect.element(page.getByRole('textbox', { name: 'Quay' })).toHaveFocus();
    show([]);
    await expect.poll(() => summary().hidden).toBe(true);
  });

  test('stays when the app stops a reset', async () => {
    await renderIn(
      design,
      <Form onReset={(event) => event.preventDefault()}>
        <ErrorSummary />
        <Field label="Ship" name="ship" required>
          <TextField />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    await send();
    await expect.poll(() => summary().hidden).toBe(false);
    await page.getByRole('button', { name: 'Again' }).click();
    await settle();
    expect(summary().hidden).toBe(false);
    expect(lines()).toHaveLength(1);
  });
});
