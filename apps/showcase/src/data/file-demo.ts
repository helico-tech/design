export const paints = [
  { value: 'rgb(65 124 148)', label: 'Harbour blue' },
  { value: 'oklch(73% 0.13 68)', label: 'Clay' },
  { value: 'hsl(165 34% 40%)', label: 'Sea green' },
] as const;

export const harbourBefore = {
  src: new URL('./pictures/harbour-before.svg', import.meta.url).href,
  alt: 'The harbour before the crane was built',
};
export const harbourAfter = {
  src: new URL('./pictures/harbour-after.svg', import.meta.url).href,
  alt: 'The harbour after the crane was built',
};
