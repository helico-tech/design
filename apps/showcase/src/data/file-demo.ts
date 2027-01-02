const drawing = (path: string): string =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200" viewBox="0 0 360 200"><path d="${path}"/></svg>`,
  );

export const paints = [
  { value: 'rgb(65 124 148)', label: 'Harbour blue' },
  { value: 'oklch(73% 0.13 68)', label: 'Clay' },
  { value: 'hsl(165 34% 40%)', label: 'Sea green' },
] as const;

export const harbourBefore = {
  src: drawing('M0 130h75l30-50h135l30 50h90v50H0z'),
  alt: 'The harbour before the crane was built',
};
export const harbourAfter = {
  src: drawing('M0 135h90l25-45h135l38 45h72v50H0z M170 90V35h-40V20h110v15h-55v55z'),
  alt: 'The harbour after the crane was built',
};
