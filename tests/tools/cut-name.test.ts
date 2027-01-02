import { expect, test } from 'vitest';
import { cutName } from '../../packages/ui/src/core/cut-name.ts';

test.each([
  ['Mooring winch 0001.svg', '0001.svg'],
  ['Engine room 0001.pdf', '0001.pdf'],
  ['Survey-101.report', '101.report'],
  ['Thickness survey, forward section 0002 B.svg', '0002 B.svg'],
  ['v1.0 minutes of the harbour meeting', 'meeting'],
  ['IMG20270102123456.jpg', '02123456.jpg'],
  ['ferry photograph.png', 'otograph.png'],
  ['notes.photoshopdoc', 'otes.photoshopdoc'],
  ['.configuration', 'onfiguration'],
  // Short ones are never cut.
  ['Quay.pdf', ''],
  ['Quay plan 12', ''],
  ['a.photoshopdoc', ''],
  // Letters that join, and letters of several parts.
  [
    '\u062a\u0642\u0631\u064a\u0631\u0627\u0644\u0633\u0641\u064a\u0646\u0629\u0627\u0644\u0643\u0628\u064a\u0631\u0629.pdf',
    '.pdf',
  ],
  ['abcdefghij\u0065\u0301abcdefg.pdf', 'abcdefg.pdf'],
])('keeps the end of %s', (name, end) => {
  const cut = cutName(name);
  expect(cut.end).toBe(end);
  expect(cut.start + cut.end).toBe(name);
  expect(cut.start).not.toBe('');
});

test('never takes a letter apart', () => {
  for (let count = 1; count < 12; count += 1) {
    const { start, end } = cutName(`a${'\u{1F6A2}'.repeat(count)}bcd.pdf`);
    expect(/^[\uDC00-\uDFFF]/.test(end) || /[\uD800-\uDBFF]$/.test(start)).toBe(false);
  }
});
