/** How the fares of the ferries are written. */
export const euros: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };

/** Of 1, so 0.45 is 45%. */
export const percent: Intl.NumberFormatOptions = { style: 'percent' };

/** What is left in a tank. */
export const liters: Intl.NumberFormatOptions = { style: 'unit', unit: 'liter' };

export const kilobytes: Intl.NumberFormatOptions = { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 };

export const celsius: Intl.NumberFormatOptions = { style: 'unit', unit: 'celsius' };

/** With the letters of the currency, for amounts in many of them. */
export const moneyIn = (currency: string): Intl.NumberFormatOptions => ({
  style: 'currency',
  currency,
  currencyDisplay: 'code',
});

export const wholeEuros: Intl.NumberFormatOptions = { ...euros, maximumFractionDigits: 0 };

export const minutes: Intl.NumberFormatOptions = {
  style: 'unit',
  unit: 'minute',
  maximumFractionDigits: 1,
};

/** For the difference between two parts: from 81% to 73% is 8 points. */
export const points: Intl.NumberFormatOptions = { maximumFractionDigits: 1, minimumFractionDigits: 1 };

export const milliseconds: Intl.NumberFormatOptions = {
  style: 'unit',
  unit: 'millisecond',
  maximumFractionDigits: 0,
};

/** A part that is small, such as the errors of a service. */
export const finePercent: Intl.NumberFormatOptions = {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};
