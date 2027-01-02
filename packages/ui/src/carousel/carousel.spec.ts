export const carouselSpec = {
  name: 'carousel',
  slots: [
    'carousel',
    'carousel-controls',
    'carousel-dots',
    'carousel-dot',
    'carousel-viewport',
    'carousel-slide',
    'carousel-item',
  ],
  axes: { controls: ['buttons', 'dots', 'both', 'none'], orientation: ['horizontal', 'vertical'] },
  states: ['disabled'],
  attributes: { current: [], 'overflow-start': [], 'overflow-end': [] },
  structural: ['carousel-slide'],
} as const;
