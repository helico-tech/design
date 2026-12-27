import {
  Button,
  Checkbox,
  Combobox,
  type ControlSize,
  IconButton,
  Link,
  NumberField,
  Progress,
  RadioGroup,
  SegmentedControl,
  Select,
  Separator,
  Slider,
  Switch,
  Tabs,
  Text,
  TextField,
  ToggleGroup,
} from '@helico-tech/ui';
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
  /**
   * Where the control starts in the capture. For what has no edge of its own to line up with: loose text, and a switch or
   * a slider, which have the colours of two faces. Without \`face\`, the size is then that of everything that is drawn.
   */
  origin?: { x: number; y: number };
  /**
   * Where the face is in the capture, when there is more to see: a box with its words, a slider with its line. The size
   * and the corner are measured there, and without `origin` also the place. Other pictures of the same control take the same part.
   */
  face?: { x: number; y: number; w: number; h: number };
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

const days = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

type Mark = 'off' | 'on' | 'mixed';
type Choice = (look: Look & { size?: 'md' | 'sm' }, mark: Mark) => React.ReactElement;

const checkbox: Choice = (look, mark) => (
  <Checkbox label="Checkbox" defaultChecked={mark === 'on'} indeterminate={mark === 'mixed'} {...look} />
);
/** The look belongs to one option, which has no prop for it. */
const radio: Choice = ({ 'data-look': forced, ...look }, mark) => (
  <RadioGroup
    aria-label="Radio"
    items={[{ value: 'on', label: 'Radio' }]}
    defaultValue={mark === 'on' ? 'on' : null}
    {...look}
    ref={(group) => {
      if (forced) group?.querySelector('[data-slot="radio-option"]')?.setAttribute('data-look', forced);
    }}
  />
);

/** A box or a dot with its words. The words begin right after `face`. */
function choices(component: string, name: string, marks: readonly Mark[], draw: Choice): FidelityCase[] {
  const face = { x: 8, y: 8, w: 32, h: 40 };
  const origin = { x: 22, y: 20 };
  return [
    ...marks.flatMap((mark): FidelityCase[] => [
      { native: `${name}.default.regular.${mark}`, component, element: draw({}, mark), face, origin },
      {
        native: `${name}.default.small.${mark}`,
        component,
        element: draw({ size: 'sm' }, mark),
        face: { x: 8, y: 8, w: 28, h: 38 },
        origin: { x: 21, y: 20 },
      },
      {
        native: `${name}.default.regular.${mark}-pressed`,
        component,
        element: draw({ 'data-look': 'active' }, mark),
        face,
        origin,
      },
      ...states.map(([state, look]) =>
        inState(state, {
          native: `${name}.${mark}.regular.${state}`,
          component,
          element: draw(look, mark),
          face,
          origin,
        }),
      ),
    ]),
    {
      native: `${name}.default.regular.focused`,
      component,
      element: draw({ 'data-look': 'focus' }, 'off'),
      face,
      origin,
      placeLike: `${name}.default.regular.off`,
    },
  ];
}

const drawSwitch = (on: boolean, look: Look & { size?: 'sm' } = {}): React.ReactElement => (
  <Switch aria-label="Switch" defaultChecked={on} {...look} />
);

function switches(mark: 'off' | 'on'): FidelityCase[] {
  const component = 'switch';
  const origin = { x: 22, y: 19.5 };
  const on = mark === 'on';
  return [
    { native: `switch.default.regular.${mark}`, component, origin, element: drawSwitch(on) },
    {
      native: `switch.default.mini.${mark}`,
      component,
      origin: { x: 28, y: 23 },
      element: drawSwitch(on, { size: 'sm' }),
    },
    ...states.map(([state, look]) =>
      inState(state, { native: `switch.${mark}.regular.${state}`, component, origin, element: drawSwitch(on, look) }),
    ),
  ];
}

const drawSlider = (look: Look & { size?: 'sm' } = {}): React.ReactElement => (
  <Slider aria-label="Slider" defaultValue={50} style={{ inlineSize: 176 }} {...look} />
);

function sliders(): FidelityCase[] {
  const component = 'slider';
  const origin = { x: 22, y: 18 };
  return [
    { component, origin, native: 'slider.default.regular.normal', element: drawSlider() },
    { component, origin: { x: 22, y: 20 }, native: 'slider.default.small.normal', element: drawSlider({ size: 'sm' }) },
    ...[...states, focused].map(([state, look]) =>
      inState(state, { component, origin, native: `slider.default.regular.${state}`, element: drawSlider(look) }),
    ),
  ];
}

const drawSegments = (size: 'lg' | 'md' | 'sm', disabled = false): React.ReactElement => (
  <SegmentedControl aria-label="View" items={days} size={size} disabled={disabled} />
);

/** The chosen segment is the face. The trough around it is darker than the window, and the face is lighter. */
function segments(): FidelityCase[] {
  const component = 'segmented-control';
  const face = { x: 12, y: 8, w: 52, h: 46 };
  return [
    {
      native: 'segmented.selectOne.small.normal',
      component,
      element: drawSegments('sm'),
      face: { ...face, w: 46, h: 42 },
    },
    { native: 'segmented.selectOne.regular.normal', component, element: drawSegments('md'), face },
    {
      native: 'segmented.selectOne.large.normal',
      component,
      element: drawSegments('lg'),
      face: { ...face, w: 60, h: 54 },
    },
    ...states.map(([state, look]) =>
      inState(state, {
        native: `segmented.selectOne.regular.${state}`,
        component,
        element: drawSegments('md', look.disabled),
        face,
      }),
    ),
    {
      native: 'segmented.selectAny.regular.normal',
      component: 'toggle-group',
      face: { x: 12, y: 8, w: 40, h: 44 },
      element: <ToggleGroup label="Days" items={days} multiple defaultValue={['day', 'month']} />,
    },
    {
      native: 'segmented.momentary.regular.normal',
      component: 'toggle-group',
      face: { x: 12, y: 8, w: 40, h: 44 },
      element: <ToggleGroup label="Days" items={days} />,
    },
  ];
}

/** A number field that is only as wide as its stepper, with the rest cut off. */
const steppers = (
  [
    ['mini', 'xs', { x: 12, y: 19.5 }],
    ['small', 'sm', { x: 12, y: 18 }],
    ['large', 'md', { x: 13, y: 19 }],
  ] as const
).map(([name, size, origin]): FidelityCase => ({
  native: `stepper.default.${name}.normal`,
  component: 'number-field',
  element: (
    <div style={{ display: 'flex', inlineSize: 28, clipPath: 'inset(-4px -4px -4px 8px)' }}>
      <NumberField aria-label="Stepper" size={size} style={{ inlineSize: 13 }} />
    </div>
  ),
  origin,
}));

/** 60 of 100, as in the captures. */
const progress: readonly FidelityCase[] = [
  {
    native: 'progressBar.determinate.regular.normal',
    component: 'progress',
    element: <Progress aria-label="Bar" value={60} showValue="none" style={{ inlineSize: 180 }} />,
    origin: { x: 20, y: 26 },
  },
  {
    native: 'progressBar.determinate.small.normal',
    component: 'progress',
    element: <Progress aria-label="Bar" value={60} showValue="none" size="sm" style={{ inlineSize: 180 }} />,
    origin: { x: 20, y: 24 },
  },
  {
    native: 'spinner.determinate.regular.normal',
    component: 'progress',
    element: <Progress aria-label="Ring" value={60} showValue="none" shape="ring" size="lg" />,
    origin: { x: 20, y: 20 },
  },
  {
    native: 'spinner.determinate.small.normal',
    component: 'progress',
    element: <Progress aria-label="Ring" value={60} showValue="none" shape="ring" />,
    origin: { x: 20, y: 20 },
  },
];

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

  ...sizes
    .filter(([name]) => name !== 'large')
    .map(([name, size]) => ({
      native: `combobox.default.${name}.normal`,
      component: 'combobox',
      element: (
        <Combobox
          aria-label="Number"
          items={[{ value: 'one', label: 'One' }]}
          defaultValue="one"
          size={size}
          style={fieldStyle(name === 'small' ? 157 : 156)}
        />
      ),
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

  ...choices('checkbox', 'checkbox', ['off', 'on', 'mixed'], checkbox),
  ...choices('radio-group', 'radio', ['off', 'on'], radio),
  ...switches('off'),
  ...switches('on'),
  {
    native: 'switch.default.regular.focused',
    component: 'switch',
    origin: { x: 22, y: 19.5 },
    element: drawSwitch(true, { 'data-look': 'focus' }),
    placeLike: 'switch.default.regular.on',
  },
  ...sliders(),
  ...segments(),
  ...steppers,
  ...progress,
  {
    native: 'tabview.default.regular.normal',
    component: 'tabs',
    element: (
      <Tabs
        label="Pages"
        items={['General', 'Advanced', 'About'].map((label) => ({
          value: label,
          label,
          panel: <div style={{ blockSize: 90 }} />,
        }))}
        style={{ inlineSize: 306 }}
      />
    ),
    origin: { x: 27, y: 26 },
  },
  {
    native: 'box.separator.regular.normal',
    component: 'separator',
    element: <Separator style={{ inlineSize: 200 }} />,
    origin: { x: 20, y: 21.5 },
  },
  {
    native: 'label.link.regular.normal',
    component: 'link',
    element: (
      <Link href="#link" appearance="quiet">
        Link
      </Link>
    ),
    origin: { x: 22, y: 20 },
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
