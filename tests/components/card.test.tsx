import { Button, Card, Checkbox, Grid, Image, Meter, Select, Switch, Table, Text, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Card in $id', (design) => {
  test('is a group with the name of its title', async () => {
    const screen = await renderIn(design, <Card title="Tij">In service</Card>);
    await expect.element(screen.getByRole('group', { name: 'Tij' })).toBeVisible();
    await expect.element(screen.getByRole('heading', { level: 2, name: 'Tij' })).toBeVisible();
  });

  test('its picture is on top for the eye and last for who listens, and the feet stand on one line', async () => {
    const picture = <Image flush src={null} alt="A ferry" width={1600} height={900} />;
    await renderIn(
      design,
      <div style={{ width: 700 }}>
        <Grid columns={2}>
          <Card title="Tij" footer="Today" media={picture} />
          <Card title="Why eleven cars had to stay behind on the quay of Skarholm" footer="Today" media={picture} />
        </Grid>
      </div>,
    );
    for (const card of slots('card')) {
      const parts = ['card-media', 'card-header', 'card-footer'].map((name) =>
        card.querySelector(`[data-slot="${name}"]`)!,
      );
      const tops = parts.map((part) => part.getBoundingClientRect().top);
      expect(tops).toEqual(tops.toSorted((a, b) => a - b));
      expect(card.firstElementChild).toBe(parts[1]);
      expect(card.lastElementChild).toBe(parts[0]);
    }
    const [short, long] = slots('card-footer').map((foot) => foot.getBoundingClientRect().bottom);
    expect(short).toBeCloseTo(long!, 0);
  });

  test('is one button as a whole, and the controls in it keep working', async () => {
    const [onClick, onCall] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <div style={{ width: 300 }}>
        <Card title="Tij" onClick={onClick} selected footer={<Button onClick={onCall}>Call</Button>}>
          <p>In service</p>
        </Card>
      </div>,
    );
    const { left, top, width, height } = screen.getByText('In service').element().getBoundingClientRect();
    (document.elementFromPoint(left + width / 2, top + height / 2) as HTMLElement).click();
    expect(onClick).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'Call' }).click();
    expect(onCall).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
    await expect.element(screen.getByRole('button', { name: 'Tij' })).toHaveAttribute('aria-current', 'true');
    expect(slot('card').dataset['selected']).toBe('');
  });

  test('every kind of control in it can be pressed, and also one that an app made', async () => {
    const [onClick, onChange, onOwn] = [vi.fn(), vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <Card title="Tij" onClick={onClick} description={<Checkbox aria-label="Choose" onCheckedChange={onChange} />}>
        <Switch label="Follow" onCheckedChange={onChange} />
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- As an app may have it. */}
        <div role="button" tabIndex={0} onClick={onOwn} onKeyDown={onOwn}>
          Own
        </div>
        <details>
          <summary>Crew</summary>
          Seven people
        </details>
        <Button disabled>Remove</Button>
      </Card>,
    );
    await screen.getByRole('checkbox', { name: 'Choose' }).click();
    await screen.getByText('Follow').click();
    await screen.getByRole('button', { name: 'Own' }).click();
    await screen.getByText('Crew').click();
    expect(document.querySelector('details')!.open).toBe(true);
    await screen.getByRole('button', { name: 'Remove' }).click({ force: true });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onOwn).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
  });

  test('the keyboard comes to the card first and then to what is in it', async () => {
    const [onClick, onCall] = [vi.fn((event: React.MouseEvent) => event.preventDefault()), vi.fn()];
    const before = location.hash;
    const screen = await renderIn(
      design,
      <Card title="Tij" href="#tij" onClick={onClick} actions={<Button onClick={onCall}>Call</Button>} />,
    );
    await pressTab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Tij' }).element());
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
    expect(location.hash).toBe(before);
    await pressTab();
    await userEvent.keyboard('{Enter}');
    expect(onCall).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('0 is something to show, and nothing leaves no empty part', async () => {
    const screen = await renderAgainIn(
      design,
      <Card title={0} description={0} actions={0} footer={0}>
        {0}
      </Card>,
    );
    expect(
      ['title', 'description', 'actions', 'body', 'footer'].map((part) => slot(`card-${part}`).textContent),
    ).toEqual(['0', '0', '0', '0', '0']);
    const nothing: React.ReactNode = null;
    await screen.rerender(
      <Card title={nothing} description="" actions={false} footer={undefined} onClick={vi.fn()}>
        Berth 4
      </Card>,
    );
    expect(slots('card-header')).toHaveLength(0);
    expect(slots('card-footer')).toHaveLength(0);
    // Without a name there is nothing that people could press.
    expect(slot('card').matches('[data-pressable], [role], [aria-labelledby]')).toBe(false);
  });

  test('its props arrive', async () => {
    const ref = React.createRef<HTMLDivElement>();
    const screen = await renderIn(
      design,
      <Card
        ref={ref}
        id="tij"
        aria-label="Ship Tij"
        title="Tij"
        level={4}
        variant="sunken"
        padding="none"
        footer="Late"
      />,
    );
    expect(ref.current).toBe(slot('card'));
    expect(ref.current!.matches('#tij[data-variant="sunken"][data-padding="none"]')).toBe(true);
    await expect.element(screen.getByRole('heading', { level: 4, name: 'Tij' })).toBeVisible();
  });

  test('long words break in it, and the button stays whole and at the end', async () => {
    const card = (
      <div style={{ width: 200 }}>
        <Card
          title="Fahrplanabweichungsbenachrichtigungseinstellungen"
          description="Fahrgastinformationsanlagensteuerung"
          actions={<Button size="sm">Ändern</Button>}
          href="#card"
        >
          <Text>Drei Überfahrten sind betroffen.</Text>
        </Card>
      </div>
    );
    await renderIn(design, card, { direction: 'rtl' });
    expect(slot('card').scrollWidth).toBeLessThanOrEqual(201);
    const [title, button, frame] = ['card-title', 'button', 'card'].map((name) => slot(name).getBoundingClientRect());
    expect(button!.right).toBeLessThanOrEqual(title!.left + 1);
    expect(button!.left).toBeGreaterThanOrEqual(frame!.left);
    expect(slot('button-label').scrollWidth).toBeLessThanOrEqual(slot('button-label').clientWidth + 1);
  });

  test('the open one says so without a link too, and a name of the app wins', async () => {
    const screen = await renderIn(
      design,
      <Card title="Zilvermeeuw" aria-label="Ship of today" selected>
        In service
      </Card>,
    );
    await expect.element(screen.getByRole('group', { name: 'Ship of today' })).toHaveAttribute('aria-current', 'true');
  });
});

test.each(packagedDesigns)('a card gives none of its own colours to what is in it, in $id', async (design) => {
  const inside = (
    <>
      <Meter aria-label="Load" value={40} />
      <TextField aria-label="Name" />
      <Select aria-label="Port" items={[{ value: 'tij', label: 'Tij' }]} />
      <Table
        label="Ships"
        columns={[
          { id: 'name', header: 'Ship', cell: (name) => name },
          { id: 'port', header: 'Port', cell: () => 'Veldhaven' },
        ]}
        rows={['Tij', 'Meridiaan']}
        getRowId={String}
      />
    </>
  );
  const looks = (): string[] =>
    ['meter-track', 'field-frame', 'select-trigger', 'table-row', 'table-cell', 'table-head-cell'].flatMap((name) =>
      slots(name).flatMap((part) =>
        [undefined, '::before', '::after'].map((pseudo) => {
          const { backgroundColor, backgroundImage, borderColor, boxShadow } = getComputedStyle(part, pseudo);
          return [name, pseudo, backgroundColor, backgroundImage, borderColor, boxShadow].join(' ');
        }),
      ),
    );
  const screen = await renderAgainIn(design, inside);
  const alone = looks();
  await screen.rerender(<Card title="Fleet">{inside}</Card>);
  expect(looks()).toEqual(alone);
});
