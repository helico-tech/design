/** How the fares of the ferries are written. */
export const euros: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };

/** Of 1, so 0.45 is 45%. */
export const percent: Intl.NumberFormatOptions = { style: 'percent' };

/** What is left in a tank. */
export const liters: Intl.NumberFormatOptions = { style: 'unit', unit: 'liter' };

export const celsius: Intl.NumberFormatOptions = { style: 'unit', unit: 'celsius' };

/** With the letters of the currency, for amounts in many of them. */
export const moneyIn = (currency: string): Intl.NumberFormatOptions => ({
  style: 'currency',
  currency,
  currencyDisplay: 'code',
});
