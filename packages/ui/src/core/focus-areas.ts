import { tabStops } from './focus';

const panelSelector = '[data-slot="floating-panel"][data-open]';
const toastSelector = '[data-slot="toast-viewport"]';
const pageFocus = new WeakMap<Document, HTMLElement>();
const available = (part: HTMLElement): boolean =>
  !part.closest('[inert], [aria-hidden="true"]') && part.checkVisibility({ visibilityProperty: true });
export const isPageStop = (part: HTMLElement): boolean =>
  !part.closest(`${panelSelector}, ${toastSelector}`) && available(part);

export function pageStop(doc: Document): HTMLElement | undefined {
  const prior = pageFocus.get(doc);
  if (prior?.isConnected && isPageStop(prior)) return prior;
  return [...doc.querySelectorAll<HTMLElement>(tabStops)].find(isPageStop);
}

/** Page, open panels in document order, active notifications, then back. Shift travels in reverse. */
export function moveBetweenFocusAreas(event: KeyboardEvent, doc: Document): void {
  if (event.defaultPrevented || event.key !== 'F6' || event.altKey || event.ctrlKey || event.metaKey) return;
  const focus = doc.activeElement;
  if (focus?.closest('[aria-modal="true"]')) return;
  const panels = [...doc.querySelectorAll<HTMLElement>(panelSelector)].filter(available);
  if (!panels.length) return;
  const toasts = [...doc.querySelectorAll<HTMLElement>(toastSelector)].filter(
    (viewport) => available(viewport) && viewport.querySelector('[data-slot="toast"]:not([inert])'),
  );
  const areas = [...panels, ...toasts];
  const index = areas.findIndex((area) => area.contains(focus));
  if (index < 0 && focus instanceof HTMLElement && focus !== doc.body && isPageStop(focus)) pageFocus.set(doc, focus);
  const next = index + (event.shiftKey ? -1 : 1);
  const area = areas[next === -2 ? areas.length - 1 : next];
  const target = area?.matches(panelSelector)
    ? area.querySelector<HTMLElement>('[data-slot="floating-panel-move"]')
    : (area ?? pageStop(doc));
  if (!target) return;
  target.focus({ preventScroll: true });
  if (doc.activeElement === target) event.preventDefault();
}
