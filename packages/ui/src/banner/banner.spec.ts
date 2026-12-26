export const bannerSpec = {
  name: 'banner',
  slots: [
    'banner',
    'banner-icon',
    'banner-body',
    'banner-content',
    'banner-title',
    'banner-description',
    'banner-actions',
    'banner-dismiss',
  ],
  axes: {
    tone: ['info', 'success', 'warning', 'danger', 'neutral'],
    placement: ['section', 'page'],
  },
  states: [],
  structural: ['banner-body', 'banner-content', 'banner-actions', 'banner-dismiss'],
} as const;
