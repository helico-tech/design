/** Text that components say by themselves. Pass translations to `DesignProvider strings`. */
export interface UiStrings {
  back: string;
  breadcrumbs: string;
  cancel: string;
  clear: string;
  close: string;
  closeSidebar: string;
  details: string;
  forward: string;
  hideDetails: string;
  hideSidebar: string;
  history: string;
  loading: string;
  /** The menu with the actions that have no room in a toolbar. */
  more: string;
  resizeDetails: string;
  resizeSidebar: string;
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
  clear: 'Clear',
  close: 'Close',
  closeSidebar: 'Close sidebar',
  details: 'Details',
  forward: 'Forward',
  hideDetails: 'Hide details',
  hideSidebar: 'Hide sidebar',
  history: 'History',
  loading: 'Loading',
  more: 'More actions',
  resizeDetails: 'Resize details',
  resizeSidebar: 'Resize sidebar',
  showDetails: 'Show details',
  showSidebar: 'Show sidebar',
  skipToContent: 'Skip to content',
  typeToConfirm: 'Type “{text}” to confirm',
  viewOptions: 'View options',
};
