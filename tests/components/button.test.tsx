import { Button, ButtonLink, ControlSizeProvider, DesignProvider } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

describe.each(designs)('Button in $id', (design) => {
  test('runs its action by pointer, Enter and Space', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(design, <Button onClick={onClick}>Save</Button>);
    await screen.getByRole('button', { name: 'Save' }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  test('stays reachable while disabled, and does nothing', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    await pressTab();
    await expect.element(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await button.click({ force: true });
    expect(onClick).not.toHaveBeenCalled();
    await expect.element(button).toHaveAttribute('aria-disabled', 'true');
  });

  test('keeps width, name and focus while loading, and blocks a second click', async () => {
    const onClick = vi.fn();
    const label = 'Save timetable';
    const screen = await renderIn(design, <Button onClick={onClick}>{label}</Button>);
    // The name gets a word for the spinner while it loads.
    const button = screen.getByRole('button', { name: /^Save timetable/ });
    await button.click();
    const { width } = slot('button').getBoundingClientRect();
    await screen.rerender(
      <DesignProvider design={design}>
        <Button loading onClick={onClick}>
          {label}
        </Button>
      </DesignProvider>,
    );
    await expect.element(button).toHaveAttribute('aria-busy', 'true');
    await expect.element(button).toHaveFocus();
    expect(slot('button').getBoundingClientRect().width).toBeCloseTo(width, 1);
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('ButtonLink is a link, also for a router', async () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const Link = ({ children, ...props }: React.ComponentProps<'a'>): React.ReactElement => (
      <a data-router="" {...props}>
        {children}
      </a>
    );
    const screen = await renderIn(
      design,
      <>
        <ButtonLink href="#plans" onClick={onClick} variant="primary">
          Plans
        </ButtonLink>
        <ButtonLink render={<Link href="#ships" />}>Ships</ButtonLink>
      </>,
    );
    const plans = screen.getByRole('link', { name: 'Plans' });
    await expect.element(plans).toHaveAttribute('href', '#plans');
    expect(screen.getByRole('button').all()).toHaveLength(0);
    plans.element().focus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    const ships = screen.getByRole('link', { name: 'Ships' });
    await expect.element(ships).toHaveAttribute('data-router');
    expect(ships.element().dataset).toMatchObject({
      slot: 'button',
      variant: 'secondary',
      tone: 'neutral',
      size: 'md',
    });
  });

  test('takes its size from the container, and a prop wins', async () => {
    await renderIn(
      design,
      <ControlSizeProvider size="xs">
        <Button>Container</Button>
        <Button size="lg">Prop</Button>
      </ControlSizeProvider>,
    );
    const [container, prop] = document.querySelectorAll('[data-slot="button"]');
    expect(container?.getAttribute('data-size')).toBe('xs');
    expect(prop?.getAttribute('data-size')).toBe('lg');
  });

  test('stands on the same line with and without an icon, and its name is only its words', async () => {
    const icon = <svg viewBox="0 0 24 24" />;
    const screen = await renderIn(
      design,
      <div style={{ display: 'flex', alignItems: 'baseline' }}>
        <Button>Plain</Button>
        <Button icon={icon}>Before</Button>
        <Button iconEnd={icon}>After</Button>
      </div>,
    );
    for (const name of ['Plain', 'Before', 'After']) {
      expect(screen.getByRole('button', { name, exact: true }).all(), name).toHaveLength(1);
    }
    const tops = [...document.querySelectorAll('[data-slot="button"]')].map((one) => one.getBoundingClientRect().top);
    // Some fonts put the baseline on a part of a pixel.
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(0.5);
  });

  test('does not send a form unless it says so', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <Button>Preview</Button>
        <Button type="submit">Send</Button>
      </form>,
    );
    await screen.getByRole('button', { name: 'Preview' }).click();
    expect(onSubmit).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Send' }).click();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
