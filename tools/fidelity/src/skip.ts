/** Captures that are not scored, and why. `pnpm fidelity` fails on a capture that is neither here nor a case. */
export interface Skip {
  /** Start of the id, or a pattern. */
  match: RegExp;
  reason: string;
  /** The component of `ui` that this waits for. As soon as it exists, the report asks for cases. */
  waitsFor?: string;
}

const newer = 'Liquid Glass or a shape from after macOS 15 (macos-15.md 3.2)';
const softEdge =
  'Drawn 19.3 px high with soft edges; a real one is exactly 20 (macos-15.md 3.2). The small and large sizes are scored';

export const skips: readonly Skip[] = [
  { match: /^button\.glass|^glass\./, reason: newer },
  { match: /^segmented\.capsule|^button\.push-(?:capsule|circle|roundedRectangle)/, reason: newer },
  { match: /^segmented\.role/, reason: 'A role from after macOS 15; looks like selectOne' },
  { match: /\.extraLarge\./, reason: 'The same picture as large (macos-15.md 3.2)' },
  { match: /^popup\.popup\.regular/, reason: softEdge },
  { match: /^button\.(?:tintSecondary|destructive)/, reason: 'Drawn as a plain button; not a style of macOS 15 (3.2)' },
  { match: /^(?:spinner|progressBar)\.indeterminate/, reason: 'One random frame of an animation (3.2)' },
  { match: /^scroller\.overlay/, reason: 'The knob is missing in the capture (3.2)' },
  { match: /^(?:levelIndicator|colorwell)/, reason: 'Drawn in the colours of macOS 27 (3.2)' },
  {
    match: /^window\./,
    reason: 'Corners, greys and alerts are not those of macOS 15 (3.2). Windows are judged by eye, with rubric 4',
  },
  { match: /^textfield\.secure/, reason: 'The dots of a password are drawn by the browser, not by our CSS' },
  { match: /^box\.primary/, reason: 'A classic group box. FormSection follows the card of System Settings (2.20)' },
  { match: /^pathcontrol/, reason: 'Shows Finder icons and names. Breadcrumbs has neither' },
  {
    match: /^button\.(?:toolbar|borderless|accessoryBar|accessoryBarAction|badge|flexiblePush|smallSquare)/,
    reason: 'A bezel that no variant stands for. `ghost` follows the bare toolbar item of 2.14, which has no capture',
  },
  { match: /^slider\.(?:circular|ticks|vertical)/, reason: 'A kind of slider that ui does not plan' },
  { match: /^button\.help/, reason: 'No component yet', waitsFor: 'info-tip' },
  { match: /^button\.(?:disclosure|pushDisclosure)/, reason: 'No component yet', waitsFor: 'collapsible' },
  { match: /^popup\.pulldown/, reason: 'A real one has an arrow. A Menu opens from a plain Button, which has none' },
  { match: /^checkbox/, reason: 'No component yet', waitsFor: 'checkbox' },
  { match: /^radio/, reason: 'No component yet', waitsFor: 'radio-group' },
  { match: /^switch/, reason: 'No component yet', waitsFor: 'switch' },
  { match: /^combobox/, reason: 'No component yet', waitsFor: 'combobox' },
  { match: /^tokenfield/, reason: 'No component yet', waitsFor: 'tag-input' },
  { match: /^segmented/, reason: 'No component yet', waitsFor: 'segmented-control' },
  { match: /^stepper/, reason: 'No component yet. Regular is drawn 19.5 px high (3.2)', waitsFor: 'number-field' },
  { match: /^slider/, reason: 'No component yet', waitsFor: 'slider' },
  { match: /^progressBar/, reason: 'No component yet', waitsFor: 'progress' },
  { match: /^spinner/, reason: 'No component yet', waitsFor: 'progress' },
  { match: /^datepicker/, reason: 'No component yet', waitsFor: 'date-field' },
  { match: /^box\.separator/, reason: 'No component yet', waitsFor: 'separator' },
  { match: /^tabview/, reason: 'No component yet', waitsFor: 'tabs' },
  { match: /^scroller/, reason: 'No component yet', waitsFor: 'scroll-area' },
  { match: /^label\.link/, reason: 'No component yet', waitsFor: 'link' },
];
