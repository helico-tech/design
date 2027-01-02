export const paints = [
  { value: 'rgb(65 124 148)', label: 'Harbour blue' },
  { value: 'oklch(73% 0.13 68)', label: 'Clay' },
  { value: 'hsl(165 34% 40%)', label: 'Sea green' },
] as const;

const surveyPicture = { width: 1600, height: 900 };
export const gangway = {
  src: new URL('./pictures/gangway.svg', import.meta.url).href,
  alt: 'A gangway between the quay and a ship',
  ...surveyPicture,
};
export const engineRoom = {
  src: new URL('./pictures/engine-room.svg', import.meta.url).href,
  alt: 'The main engine with its pipes',
  ...surveyPicture,
};
export const pilotLadder = {
  src: new URL('./pictures/pilot-ladder.svg', import.meta.url).href,
  alt: 'A pilot ladder along the side of a ship',
  ...surveyPicture,
};

export const harbourBefore = {
  src: new URL('./pictures/harbour-before.svg', import.meta.url).href,
  alt: 'The harbour before the crane was built',
};
export const harbourAfter = {
  src: new URL('./pictures/harbour-after.svg', import.meta.url).href,
  alt: 'The harbour after the crane was built',
};
