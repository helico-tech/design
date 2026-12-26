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
  resizeDetails: string;
  resizeSidebar: string;
  showDetails: string;
  showSidebar: string;
  skipToContent: string;
  /** `{text}` is replaced by the word that the user must type. */
  typeToConfirm: string;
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
  resizeDetails: 'Resize details',
  resizeSidebar: 'Resize sidebar',
  showDetails: 'Show details',
  showSidebar: 'Show sidebar',
  skipToContent: 'Skip to content',
  typeToConfirm: 'Type “{text}” to confirm',
};
