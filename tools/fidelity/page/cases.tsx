import { Button, IconButton, Select, Text, TextField, type ControlSize } from '@helico-tech/ui';
import type * as React from 'react';

export interface FidelityCase {
  /** The id of the native capture, and of the case. */
  native: string;
  /** The component of `ui` that it shows. One contact sheet per component. */
  component: string;
  element: React.ReactElement;
  /** Parts that may not look the same, because the drawing on them has to be our own. Left out of the image score. */
  mask?: string;
  /** The capture shows a text caret. */
  caret?: boolean;
  windowState?: 'inactive';
  /** The same control without a focus ring, to find its place in the capture. */
  placeLike?: string;
  /** What is wrong with the capture, so that nobody bends the CSS to it. The score stays low and counts apart. */
  flaw?: string;
  /** Loose text has no edge to line up with: where its line box starts in the capture. */
  origin?: { x: number; y: number };
}

/** `size` of a capture, and ours. A capture called "extraLarge" is the same picture as "large". */
const sizes: readonly (readonly [string, ControlSize])[] = [
  ['mini', 'xs'],
  ['small', 'sm'],
  ['regular', 'md'],
  ['large', 'lg'],
];

type Look = { disabled?: boolean; 'data-look'?: string };
/** `state` of a capture, and how to get it. The inactive window is an attribute of the scope. */
const states: readonly (readonly [string, Look])[] = [
  ['disabled', { disabled: true }],
  ['inactiveWindow', {}],
];
const pressed = ['pressed', { 'data-look': 'active' }] as const;
const focused = ['focused', { 'data-look': 'focus' }] as const;

/** AppKit gave these bezels less height than they need, so they are drawn lower and with soft edges. */
const squeezed: Readonly<Record<string, string>> = {
  'button.mini': 'drawn 12.2 px high instead of 13',
  'button.small': 'drawn 15.4 px high instead of 16',
  'popup.mini': 'drawn 12.2 px high instead of 13',
};
/** The capture without a state sets the text 1 px higher. A real one (Safari 18 settings) agrees with that. */
const lowText = 'its text is 1 px lower than in a real field';

/** Any drawing will do: it is masked. */
const share = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
    <path d="M12 3v12M8 7l4-4 4 4M5 11v10h14V11" />
  </svg>
);

const fieldStyle = (width: number): React.CSSProperties => ({ inlineSize: width });
const icon = '[data-slot="icon"]';
const schemes = [
  { value: 'automatic', label: 'Automatic' },
  { value: 'light', label: 'Light' },
];

/** What a state needs besides the props of the control. */
function inState(state: string, item: FidelityCase, more: Partial<FidelityCase> = {}): FidelityCase {
  if (state === 'inactiveWindow') return { ...item, windowState: 'inactive' };
  if (state !== 'focused') return item;
  return { ...item, placeLike: item.native.replace(/focused$/, 'normal'), ...more };
}

function buttons(kind: 'push' | 'default'): FidelityCase[] {
  const variant = kind === 'default' ? 'primary' : 'secondary';
  const looks = kind === 'push' ? [pressed, ...states, focused] : [pressed, ...states];
  const inSizes = sizes.map(([name, size]) => ({
    native: `button.${kind}.${name}.normal`,
    component: 'button',
    flaw: squeezed[`button.${name}`],
    element: (
      <Button variant={variant} size={size}>
        Button
      </Button>
    ),
  }));
  const inStates = looks.map(([name, look]) =>
    inState(
      name,
      {
        native: `button.${kind}.regular.${name}`,
        component: 'button',
        element: (
          <Button variant={variant} {...look}>
            Button
          </Button>
        ),
      },
      { flaw: 'the top of the ring is cut off by 1 px' },
    ),
  );
  return [...inSizes, ...inStates];
}

/** Everything in `ui` that has a capture we can trust. What has none is in `src/skip.ts`, with the reason. */
export const cases: readonly FidelityCase[] = [
  ...buttons('push'),
  ...buttons('default'),
  {
    native: 'button.pushIconText.regular.normal',
    component: 'button',
    element: <Button icon={share}>Share</Button>,
    mask: 'svg',
  },
  {
    native: 'button.pushIcon.regular.normal',
    component: 'icon-button',
    element: <IconButton variant="secondary" label="Share" icon={share} />,
    mask: 'svg',
  },

  ...sizes
    .filter(([name]) => name !== 'regular')
    .map(([name, size]) => ({
      native: `popup.popup.${name}.normal`,
      component: 'select',
      flaw: squeezed[`popup.${name}`],
      element: <Select aria-label="Appearance" items={schemes} defaultValue="automatic" size={size} />,
      mask: icon,
    })),

  ...sizes.map(([name, size]) => ({
    native: `textfield.default.${name}.normal`,
    component: 'text-field',
    element: <TextField aria-label="Name" defaultValue="Text" size={size} style={fieldStyle(158)} />,
  })),
  ...[...states, focused].map(([name, look]) =>
    inState(
      name,
      {
        native: `textfield.default.regular.${name}`,
        component: 'text-field',
        element: <TextField aria-label="Name" defaultValue="Text" style={fieldStyle(158)} {...look} />,
        flaw: lowText,
      },
      { caret: true },
    ),
  ),
  {
    native: 'textfield.default.regular.placeholder',
    component: 'text-field',
    element: <TextField aria-label="Name" placeholder="Placeholder" style={fieldStyle(158)} />,
    flaw: lowText,
  },

  ...sizes.map(([name, size]) => ({
    native: `searchfield.default.${name}.normal`,
    component: 'search-field',
    element: <TextField type="search" aria-label="Search" placeholder="Search" size={size} style={fieldStyle(178)} />,
    mask: icon,
  })),
  ...[...states, focused].map(([name, look]) =>
    inState(
      name,
      {
        native: `searchfield.default.regular.${name}`,
        component: 'search-field',
        element: <TextField type="search" aria-label="Search" placeholder="Search" style={fieldStyle(178)} {...look} />,
        mask: icon,
      },
      { caret: true },
    ),
  ),
  {
    native: 'searchfield.default.regular.filled',
    component: 'search-field',
    element: <TextField type="search" aria-label="Search" defaultValue="Query" style={fieldStyle(178)} />,
    mask: icon,
  },

  {
    native: 'label.body.regular.normal',
    component: 'text',
    element: <Text variant="label">Body label</Text>,
    origin: { x: 22, y: 20 },
  },
  {
    native: 'label.secondary.regular.normal',
    component: 'text',
    element: (
      <Text variant="label" tone="secondary">
        Secondary label
      </Text>
    ),
    origin: { x: 22, y: 20 },
  },
];
