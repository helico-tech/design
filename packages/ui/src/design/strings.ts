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
  /** Takes a `Banner` away. */
  dismiss: string;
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
  /** Behind the last picture of an `AvatarGroup`. `{count}` is a number. */
  moreItems: string;
  /** After the words of a `Link` that is `external`. */
  newWindow: string;
  /** In a `Table` without rows, when the app says nothing better. */
  noRows: string;
  /** For people who hear the page, in place of a dash. */
  noValue: string;
  /** What a screen reader calls a number field. */
  numberField: string;
  /** After the label of a field that may stay empty. */
  optional: string;
  /** The second handle of a range. `{label}` is the name of the slider. */
  rangeEnd: string;
  /** The first handle of a range. `{label}` is the name of the slider. */
  rangeStart: string;
  /** The cross of a `Tag`. `{name}` is replaced by its words. */
  remove: string;
  resizeDetails: string;
  resizeSidebar: string;
  retry: string;
  /** The box above a `CheckboxGroup` that switches all of them. */
  selectAll: string;
  showDetails: string;
  showSidebar: string;
  skipToContent: string;
  /** The words of a `StatusIcon` without its own. */
  statusActive: string;
  statusBacklog: string;
  statusCancelled: string;
  statusDone: string;
  statusFailed: string;
  statusLate: string;
  statusOff: string;
  statusOk: string;
  statusReview: string;
  statusTodo: string;
  /** What a colour means, for people who do not see it. */
  toneDanger: string;
  toneInfo: string;
  toneSuccess: string;
  toneWarning: string;
  /** `{text}` is replaced by the word that the user must type. */
  typeToConfirm: string;
  /** An amount out of a whole, such as 512 of 640. */
  ofTotal: string;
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
  dismiss: 'Dismiss',
  forward: 'Forward',
  hideDetails: 'Hide details',
  hideSidebar: 'Hide sidebar',
  history: 'History',
  increase: 'Increase',
  loading: 'Loading',
  mixed: 'Mixed',
  more: 'More actions',
  moreItems: '{count} more',
  newWindow: 'opens in a new window',
  noRows: 'Nothing here yet',
  noValue: 'No value',
  numberField: 'Number field',
  optional: 'optional',
  rangeEnd: '{label}, end',
  rangeStart: '{label}, start',
  remove: 'Remove {name}',
  resizeDetails: 'Resize details',
  resizeSidebar: 'Resize sidebar',
  retry: 'Try again',
  selectAll: 'Select all',
  showDetails: 'Show details',
  showSidebar: 'Show sidebar',
  skipToContent: 'Skip to content',
  statusActive: 'In progress',
  statusBacklog: 'Backlog',
  statusCancelled: 'Cancelled',
  statusDone: 'Done',
  statusFailed: 'Failed',
  statusLate: 'Late',
  statusOff: 'Off',
  statusOk: 'OK',
  statusReview: 'In review',
  statusTodo: 'To do',
  toneDanger: 'Problem',
  toneInfo: 'Information',
  toneSuccess: 'Success',
  toneWarning: 'Warning',
  typeToConfirm: 'Type “{text}” to confirm',
  ofTotal: '{value} of {total}',
  viewOptions: 'View options',
};
