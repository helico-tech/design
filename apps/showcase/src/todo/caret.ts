let canvas: CanvasRenderingContext2D | null = null;

/** Where a field starts, and how wide each of the first letters are. */
function measure(input: HTMLInputElement): { start: number; widthOf: (count: number) => number } {
  canvas ??= document.createElement('canvas').getContext('2d');
  const { font, letterSpacing, paddingLeft, paddingRight, textAlign } = getComputedStyle(input);
  if (canvas) Object.assign(canvas, { font, letterSpacing });
  const widthOf = (count: number): number => canvas?.measureText(input.value.slice(0, count)).width ?? 0;
  const box = input.getBoundingClientRect();
  const left = box.left + Number.parseFloat(paddingLeft) - input.scrollLeft;
  // English on a page that goes from right to left stands at the right.
  const right = box.right - Number.parseFloat(paddingRight) - widthOf(input.value.length);
  return { start: textAlign === 'right' ? Math.max(left, right) : left, widthOf };
}

/** The place of the text cursor on the screen. In text from right to left it counts letters, which is close enough. */
export function caretPlace(input: HTMLInputElement): number {
  const count = input.selectionStart ?? 0;
  if (getComputedStyle(input).direction === 'rtl') return count;
  const { start, widthOf } = measure(input);
  return start + widthOf(count);
}

/** The letter in another field that is closest to such a place. */
export function letterAt(input: HTMLInputElement, place: number): number {
  const { length } = input.value;
  if (getComputedStyle(input).direction === 'rtl') return Math.min(place, length);
  const { start, widthOf } = measure(input);
  let count = 0;
  while (count < length && start + (widthOf(count) + widthOf(count + 1)) / 2 < place) count += 1;
  return count;
}
