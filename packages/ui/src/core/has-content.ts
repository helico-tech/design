import type * as React from 'react';

/** Whether React shows anything for it. 0 is a value, such as a count, and must not go missing as it does with `&&`. */
export const hasContent = (node: React.ReactNode): boolean =>
  node !== undefined && node !== null && node !== '' && typeof node !== 'boolean';
