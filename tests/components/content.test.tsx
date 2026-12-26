import { Breadcrumbs, Button, DesignProvider, Field, FormSection, Stack, Text, TextField } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Content in $id', (design) => {
  test('Breadcrumbs: links to the levels above, and names the page itself', async () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <Breadcrumbs
        items={[
          { label: 'Fleet', href: '/fleet', onClick },
          { label: 'Ferries' },
          { label: 'Tij', href: '/fleet/tij' },
        ]}
      />,
    );
    await expect.element(screen.getByRole('navigation', { name: 'Breadcrumbs' })).toBeVisible();
    await screen.getByRole('link', { name: 'Fleet' }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link').all()).toHaveLength(1);
    await expect.element(screen.getByText('Tij')).toHaveAttribute('aria-current', 'page');
    expect(slots('breadcrumbs-separator')).toHaveLength(2);
  });

  test('FormSection: is a named region, and gives its fields the direction of the design', async () => {
    const screen = await renderIn(
      design,
      <FormSection title="Crossing" description="Changes the public timetable." footer={<Button>Save</Button>}>
        <Field label="Ship">
          <TextField />
        </Field>
        <Field label="Berth" orientation="vertical">
          <TextField />
        </Field>
      </FormSection>,
    );
    await expect.element(screen.getByRole('region', { name: 'Crossing' })).toBeVisible();
    await expect.element(screen.getByRole('heading', { level: 2, name: 'Crossing' })).toBeVisible();
    expect(slots('field').map((field) => field.dataset['orientation'])).toEqual([
      design.options.formSection.fieldOrientation,
      'vertical',
    ]);
  });

  test('Text: has the element of its role, another one with render, and cuts one line', async () => {
    const long = 'The night boat to Oosterbaai leaves from the northern terminal while the bridge is closed. '.repeat(
      4,
    );
    const screen = await renderIn(
      design,
      <>
        <Text variant="title">Departures</Text>
        {/* oxlint-disable-next-line jsx-a11y/heading-has-content -- The text comes from the component. */}
        <Text variant="heading" render={<h3 />}>
          Today
        </Text>
        <Text truncate>{long}</Text>
      </>,
    );
    await expect.element(screen.getByRole('heading', { level: 1, name: 'Departures' })).toBeVisible();
    await expect.element(screen.getByRole('heading', { level: 3, name: 'Today' })).toBeVisible();
    const cut = slots('text')[2];
    expect(cut?.scrollWidth).toBeGreaterThan(cut?.clientWidth ?? 0);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
  });

  test('Stack: goes down or across, and mirrors itself', async () => {
    await renderIn(
      design,
      <>
        <Stack gap="lg">
          <i>a</i>
          <i>b</i>
        </Stack>
        <Stack direction="row" gap="lg">
          <i>a</i>
          <i>b</i>
        </Stack>
      </>,
      { direction: 'rtl' },
    );
    const [column, row] = slots('stack').map((stack) =>
      [...stack.children].map((child) => child.getBoundingClientRect()),
    );
    expect(column?.[1]?.top).toBeGreaterThan(column?.[0]?.bottom ?? Infinity);
    expect(row?.[1]?.right).toBeLessThan(row?.[0]?.left ?? 0);
  });

  test('Icons are decoration, and only the ones that point somewhere turn around', async () => {
    await renderIn(
      design,
      <>
        <Breadcrumbs items={[{ label: 'Fleet', href: '/fleet' }, { label: 'Tij' }]} />
        <TextField type="search" aria-label="Search" />
      </>,
      { direction: 'rtl' },
    );
    const icon = (name: string): Element | null => document.querySelector(`[data-icon="${name}"]`);
    for (const name of ['breadcrumbSeparator', 'search'])
      expect(icon(name)?.closest('[aria-hidden="true"]')).not.toBeNull();
    const direction = (name: string): string => getComputedStyle(icon(name) ?? document.body).scale;
    expect(direction('breadcrumbSeparator')).toBe('-1 1');
    expect(direction('search')).toBe('none');
  });

  test('Breadcrumbs: two levels with one name, and links of a router', async () => {
    const Link = ({ children, ...props }: React.ComponentProps<'a'>): React.ReactElement => (
      <a data-router="" {...props}>
        {children}
      </a>
    );
    const screen = await renderIn(
      design,
      <Breadcrumbs
        items={[
          { label: 'Fleet', render: <Link href="#fleet" /> },
          { label: 'Tij', href: '#fleet/tij' },
          { label: 'Tij' },
        ]}
      />,
    );
    await expect.element(screen.getByRole('link', { name: 'Fleet' })).toHaveAttribute('data-router');
    expect(slots('breadcrumbs-item').map((item) => item.textContent)).toEqual(['Fleet', 'Tij', 'Tij']);
  });

  test('Breadcrumbs: the levels above make room before the page itself does', async () => {
    const at = (width: number): React.ReactElement => (
      <DesignProvider design={design}>
        <div style={{ width }}>
          <Breadcrumbs
            items={[
              { label: 'Veldhaven Ferries', href: '#home' },
              { label: 'Maintenance and inspection', href: '#maintenance' },
              { label: 'Yearly dry dock' },
            ]}
          />
        </div>
      </DesignProvider>
    );
    const screen = await render(at(1000));
    const cut = (element: HTMLElement | undefined): boolean =>
      (element?.scrollWidth ?? 0) > (element?.clientWidth ?? 0);
    const current = (): HTMLElement | undefined => slots('breadcrumbs-text').at(-1);
    const links = (): HTMLElement[] => slots('breadcrumbs-link');
    expect([...links(), current()].map(cut)).toEqual([false, false, false]);
    const full = slot('breadcrumbs-list').lastElementChild!.getBoundingClientRect().right;
    await screen.rerender(at(Math.ceil(full * 0.7)));
    expect(cut(links()[1])).toBe(true);
    expect(cut(current())).toBe(false);
    // What is left of a name ends where the next separator starts, without a hole.
    const [, second] = links();
    const separator = slots('breadcrumbs-separator')[1];
    const gap = (separator?.getBoundingClientRect().left ?? 0) - (second?.getBoundingClientRect().right ?? 0);
    expect(gap).toBeLessThanOrEqual(12);
  });

  test('A word without a place to break never makes the page wider', async () => {
    const word = 'Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen';
    await renderIn(
      design,
      <div style={{ width: 200 }} className="narrow">
        <Text>{word}</Text>
        <FormSection title={word} description={word}>
          <Field label={word} description={word} error={word}>
            <TextField defaultValue={word} />
          </Field>
        </FormSection>
        <Button>{word}</Button>
        <Breadcrumbs items={[{ label: word, href: '#a' }, { label: word }]} />
      </div>,
    );
    const right = Math.max(
      ...[...document.querySelectorAll('.narrow *')].map((element) => element.getBoundingClientRect().right),
    );
    const { left } = document.querySelector('.narrow')!.getBoundingClientRect();
    // A design may let the ground of a link stand out a little, so that the words line up.
    expect(right - left).toBeLessThanOrEqual(208);
  });
});
