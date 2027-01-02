/** Everything that has to happen after one event, without a frame of the screen. */
const afterwards = (turns = 5): Promise<void> =>
  turns === 0 ? Promise.resolve() : Promise.resolve().then(() => afterwards(turns - 1));

/**
 * Presses a button with the mouse, and then keys before the screen draws again. `userEvent` is too slow to be this fast, and a
 * test with it passes or not by luck. Each key goes to what has the focus at that moment.
 */
export async function pressAndType(button: Element | null, ...keys: string[]): Promise<void> {
  if (button) {
    const at = { bubbles: true, cancelable: true, button: 0, detail: 1 };
    button.dispatchEvent(
      new PointerEvent('pointerdown', { ...at, pointerType: 'mouse', pointerId: 1, width: 1, height: 1 }),
    );
    button.dispatchEvent(new MouseEvent('mousedown', at));
    (button as HTMLElement).focus();
    button.dispatchEvent(
      new PointerEvent('pointerup', { ...at, pointerType: 'mouse', pointerId: 1, width: 1, height: 1 }),
    );
    button.dispatchEvent(new MouseEvent('mouseup', at));
    button.dispatchEvent(new PointerEvent('click', { ...at, pointerType: 'mouse' }));
    await afterwards();
  }
  for (const key of keys) {
    const event = { key, code: key, bubbles: true, cancelable: true };
    const target = document.activeElement ?? document.body;
    if (
      target.dispatchEvent(new KeyboardEvent('keydown', event)) &&
      key === 'Enter' &&
      target instanceof HTMLButtonElement
    )
      target.click();
    target.dispatchEvent(new KeyboardEvent('keyup', event));
    // oxlint-disable-next-line no-await-in-loop -- One key after the other.
    await afterwards();
  }
}
