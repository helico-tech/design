const cell = (value: number | string | null): string => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

/** Gives people a file that the page made, as a table that every program can read. */
export function downloadTable(name: string, rows: readonly (readonly (number | string | null)[])[]): void {
  // The first letter says that it is UTF-8. Without it a spreadsheet writes "KrÃ¥kvik".
  const text = `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
  const address = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  link.click();
  URL.revokeObjectURL(address);
}
