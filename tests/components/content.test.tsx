import { Breadcrumbs, Button, DesignProvider, Field, FormSection, Stack, Text, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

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

  test('Text: an icon before a word has the size that the design gives to icons, and the line stays as high', async () => {
    await renderIn(
      design,
      <>
        <Text>On time</Text>
        <Text>
          <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true" /> On time
        </Text>
      </>,
    );
    const [plain, withIcon] = slots('text');
    const icon = withIcon!.querySelector('svg')!.getBoundingClientRect();
    const size = getComputedStyle(withIcon!).getPropertyValue('--ui-icon-md');
    expect([icon.width, icon.height].map((side) => `${side}px`)).toEqual([size, size]);
    expect(withIcon!.getBoundingClientRect().height).toBeCloseTo(plain!.getBoundingClientRect().height, 0);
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

  test('Text: cuts one line in every variant', async () => {
    const long = 'The night boat to Oosterbaai leaves from the northern terminal while the bridge is closed. '.repeat(
      4,
    );
    const variants = ['body', 'caption', 'label', 'heading', 'title', 'code', 'reading'] as const;
    await renderIn(
      design,
      <div style={{ width: 300 }}>
        {variants.map((variant) => (
          <React.Fragment key={variant}>
            <Text variant={variant} truncate>
              Boat
            </Text>
            <Text variant={variant} truncate>
              {long}
            </Text>
          </React.Fragment>
        ))}
      </div>,
    );
    const height = (index: number): number => slots('text')[index]!.getBoundingClientRect().height;
    expect(variants.map((_, index) => height(index * 2 + 1))).toEqual(variants.map((_, index) => height(index * 2)));
    for (const text of slots('text')) expect(text.getBoundingClientRect().width).toBeLessThanOrEqual(300);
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
    for (const name of ['breadcrumbSeparator', 'back']) expect(direction(name), name).toBe('-1 1');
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

  test('Breadcrumbs: stops at the level above when a heading names the page', async () => {
    const screen = await renderIn(
      design,
      <Breadcrumbs
        endsWithCurrent={false}
        items={[
          { label: 'Fleet', href: '#fleet' },
          { label: 'Ferries', href: '#ferries' },
        ]}
      />,
    );
    expect(
      screen
        .getByRole('link')
        .all()
        .map((link) => link.element().textContent),
    ).toEqual(['Fleet', 'Ferries']);
    expect(slots('breadcrumbs-separator')).toHaveLength(2);
    expect(document.querySelector('[aria-current]')).toBeNull();
  });

  test.each(['ltr', 'rtl'] as const)(
    'Breadcrumbs: without room for every step only the way back is left, %s',
    async (direction) => {
      const at = (width: number): React.ReactElement => (
        <DesignProvider design={design} direction={direction}>
          <div style={{ width }}>
            <Breadcrumbs
              items={[
                { label: 'Veldhaven Ferries', href: '#home' },
                { label: 'Maintenance', href: '#maintenance' },
                { label: 'Yearly dry dock' },
              ]}
            />
          </div>
          <button type="button">After</button>
        </DesignProvider>
      );
      const screen = await render(at(1000));
      const seen = (): string[] =>
        [...slots('breadcrumbs-link'), ...slots('breadcrumbs-text')]
          .filter((element) => element.closest('li')!.getBoundingClientRect().width > 1)
          .map((element) => element.textContent);
      const all = ['Veldhaven Ferries', 'Maintenance', 'Yearly dry dock'];
      expect(seen()).toEqual(all);
      expect(slots('breadcrumbs-back').every((arrow) => arrow.getBoundingClientRect().width === 0)).toBe(true);

      const boxes = slots('breadcrumbs-item').map((item) => item.getBoundingClientRect());
      const full = Math.max(...boxes.map(({ right }) => right)) - Math.min(...boxes.map(({ left }) => left));
      const first = screen.getByRole('link', { name: 'Veldhaven Ferries' });
      first.element().focus();
      await screen.rerender(at(Math.floor(full - 20)));
      await expect.poll(seen).toEqual(['Maintenance']);
      const link = screen.getByRole('link', { name: 'Maintenance', exact: true });
      // Its own name is whole, and the arrow points back in the direction of reading.
      expect(link.element().scrollWidth).toBeLessThanOrEqual(link.element().clientWidth);
      const arrow = link.element().querySelector('[data-slot="breadcrumbs-back"]')!.getBoundingClientRect();
      const box = link.element().getBoundingClientRect();
      expect(arrow.width).toBeGreaterThan(0);
      expect(arrow.left - box.left < box.right - arrow.right).toBe(direction === 'ltr');
      // Screen readers still hear where they are, and the keyboard finds only what people see.
      await expect.element(screen.getByText('Yearly dry dock')).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('listitem').all()).toHaveLength(2);
      expect(slots('breadcrumbs-separator').every((one) => one.getBoundingClientRect().width === 0)).toBe(true);
      // The link that had the focus is gone, so the way back has it.
      await expect.element(link).toHaveFocus();
      await pressTab();
      await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

      await screen.rerender(at(40));
      await expect.poll(() => link.element().scrollWidth > link.element().clientWidth).toBe(true);
      expect(slot('breadcrumbs').getBoundingClientRect().width).toBeLessThanOrEqual(40);

      await screen.rerender(at(1000));
      await expect.poll(seen).toEqual(all);
    },
  );

  test('Breadcrumbs: without a link above it keeps the name of the page', async () => {
    await renderIn(
      design,
      <div style={{ width: 100 }}>
        <Breadcrumbs items={[{ label: 'Maintenance and inspection' }, { label: 'Yearly dry dock and paint' }]} />
      </div>,
    );
    const [above, current] = slots('breadcrumbs-item').map((item) => item.getBoundingClientRect());
    expect(above?.width).toBe(0);
    expect(current?.width).toBeGreaterThan(50);
    expect(current?.width).toBeLessThanOrEqual(112);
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
