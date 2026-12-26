/** Text that components say by themselves. Pass translations to `DesignProvider strings`. */
export interface UiStrings {
  back: string;
  breadcrumbs: string;
  cancel: string;
  /** `{count}` and `{max}` are replaced by numbers. */
  characterCount: string;
  /** The same without a limit. Not "12 characters", or a language needs another word for one. */
  characterTotal: string;
  /** Under a `CheckboxGroup` that is `required` and has nothing on. */
  chooseAtLeastOne: string;
  clear: string;
  close: string;
  closeSidebar: string;
  /** The buttons of a number field: the other one is `increase`. */
  decrease: string;
  details: string;
  forward: string;
  hideDetails: string;
  hideSidebar: string;
  history: string;
  increase: string;
  loading: string;
  /** In place of a value, when the selected things have different ones. */
  mixed: string;
  /** The menu with the actions that have no room in a toolbar. */
  more: string;
  /** What a screen reader calls a number field. */
  numberField: string;
  /** After the label of a field that may stay empty. */
  optional: string;
  /** The second handle of a range. `{label}` is the name of the slider. */
  rangeEnd: string;
  /** The first handle of a range. `{label}` is the name of the slider. */
  rangeStart: string;
  resizeDetails: string;
  resizeSidebar: string;
  /** The box above a `CheckboxGroup` that switches all of them. */
  selectAll: string;
  showDetails: string;
  showSidebar: string;
  skipToContent: string;
  /** `{text}` is replaced by the word that the user must type. */
  typeToConfirm: string;
  /** The toolbar with what changes how a page shows its data, such as a filter. */
  viewOptions: string;
}

export const englishStrings: UiStrings = {
  back: 'Back',
  breadcrumbs: 'Breadcrumbs',
  cancel: 'Cancel',
  characterCount: '{count} of {max} characters',
  characterTotal: 'Characters: {count}',
  chooseAtLeastOne: 'Choose at least one.',
  clear: 'Clear',
  close: 'Close',
  closeSidebar: 'Close sidebar',
  decrease: 'Decrease',
  details: 'Details',
  forward: 'Forward',
  hideDetails: 'Hide details',
  hideSidebar: 'Hide sidebar',
  history: 'History',
  increase: 'Increase',
  loading: 'Loading',
  mixed: 'Mixed',
  more: 'More actions',
  numberField: 'Number field',
  optional: 'optional',
  rangeEnd: '{label}, end',
  rangeStart: '{label}, start',
  resizeDetails: 'Resize details',
  resizeSidebar: 'Resize sidebar',
  selectAll: 'Select all',
  showDetails: 'Show details',
  showSidebar: 'Show sidebar',
  skipToContent: 'Skip to content',
  typeToConfirm: 'Type “{text}” to confirm',
  viewOptions: 'View options',
};
