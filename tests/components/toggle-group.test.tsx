import { Button, type ChoiceOption, ToggleGroup } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, pressTabBack, renderIn, slots } from '../support/render';

const layers = [
  { value: 'tide', label: 'Tide' },
  { value: 'wind', label: 'Wind' },
  { value: 'ice', label: 'Ice', disabled: true },
  { value: 'traffic', label: 'Traffic' },
] as const satisfies readonly ChoiceOption[];

const pressed = (): (string | null)[] => slots('toggle').map((toggle) => toggle.getAttribute('aria-pressed'));

describe.each(designs)('ToggleGroup in $id', (design) => {
  test('can have more than one on, with the pointer and with the keyboard', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <ToggleGroup label="Layers" multiple items={layers} onValueChange={onValueChange} />,
    );
    await screen.getByRole('button', { name: 'Tide' }).click();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['tide', 'wind']);
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(['tide']);
    expect(pressed()).toEqual(['true', 'false', 'false', 'false']);
  });

  test('has one on at most without `multiple`, and that one can go off again', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <ToggleGroup label="Layers" items={layers} defaultValue={['tide']} onValueChange={onValueChange} />,
    );
    await screen.getByRole('button', { name: 'Wind' }).click();
    expect(pressed()).toEqual(['false', 'true', 'false', 'false']);
    await screen.getByRole('button', { name: 'Wind' }).click();
    expect(pressed()).toEqual(['false', 'false', 'false', 'false']);
    expect(onValueChange.mock.calls).toEqual([[['wind']], [[]]]);
  });

  test('is one stop for Tab, and the arrow keys, Home and End go through it', async () => {
    const screen = await renderIn(
      design,
      <>
        <ToggleGroup label="Layers" items={layers} />
        <Button>Next</Button>
      </>,
    );
    const at = (name: string) => screen.getByRole('button', { name });
    await pressTab();
    await expect.element(at('Tide')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(at('Traffic')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(at('Tide')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(at('Wind')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(at('Tide')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await pressTab();
    await expect.element(at('Next')).toHaveFocus();
    await pressTabBack();
    await expect.element(at('Wind')).toHaveFocus();
    expect(pressed()).toEqual(['false', 'false', 'false', 'false']);
  });

  test('turns the arrow keys around from right to left', async () => {
    const screen = await renderIn(design, <ToggleGroup label="Layers" items={layers} />, { direction: 'rtl' });
    const [tide, wind] = slots('toggle').map((toggle) => toggle.getBoundingClientRect());
    expect(wind!.right).toBeLessThanOrEqual(tide!.left + 1);
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(screen.getByRole('button', { name: 'Wind' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('button', { name: 'Tide' })).toHaveFocus();
  });

  test('keeps the value of a parent that says no', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <ToggleGroup label="Layers" items={layers} value={['tide']} onValueChange={onValueChange} />,
    );
    await screen.getByRole('button', { name: 'Wind' }).click();
    expect(onValueChange.mock.calls).toEqual([[['wind']]]);
    expect(pressed()).toEqual(['true', 'false', 'false', 'false']);
  });

  test('can be disabled, as a whole or one of them', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <ToggleGroup label="Layers" items={layers} onValueChange={onValueChange} />
        <ToggleGroup label="Berths" disabled items={[{ value: '1', label: 'Berth 1' }]} onValueChange={onValueChange} />
      </>,
    );
    await screen.getByRole('button', { name: 'Ice' }).click({ force: true });
    await screen.getByRole('button', { name: 'Berth 1' }).click({ force: true });
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('button', { name: 'Berth 1' })).toBeDisabled();
  });

  test('names the group, and shows the words of icons only when asked', async () => {
    const items = [{ value: 'bold', label: 'Bold', icon: <svg /> }];
    const screen = await renderIn(
      design,
      <>
        <ToggleGroup label="Style" items={items} />
        <ToggleGroup label="Style with words" items={items} showLabels />
      </>,
    );
    const group = screen.getByRole('group', { name: 'Style', exact: true });
    await expect.element(group.getByRole('button', { name: 'Bold' })).toBeVisible();
    expect(slots('toggle-label').map((label) => label.textContent)).toEqual(['Bold']);
  });
});
