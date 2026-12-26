import { flatten, parseCss, splitList } from '@helico-tech/design-build/css-parse';
import { describe, expect, test } from 'vitest';

describe('parseCss', () => {
  test('keeps nested rules, declarations and line numbers', () => {
    const file = parseCss(`@import './a.css';
/* one
   two */
@layer components {
  .a {
    color: var(--x);
    background: url("data:;{}");
    &:hover { color: inherit }
  }
}`);
    expect(file.statements).toEqual([{ text: "@import './a.css'", line: 1 }]);
    expect(file.comments[0]).toMatchObject({ line: 2 });
    const rule = file.rules[0]?.rules[0];
    expect(rule).toMatchObject({ prelude: '.a', line: 5 });
    expect(rule?.declarations).toEqual([
      { property: 'color', value: 'var(--x)', line: 6 },
      { property: 'background', value: 'url("data:;{}")', line: 7 },
    ]);
    expect(rule?.rules[0]?.declarations[0]?.value).toBe('inherit');
  });

  test.each([
    ['.a { color: red', 'without "}"'],
    ['.a { } }', 'without "{"'],
    ['.a { color }', 'is not a declaration'],
    ['/* open', 'has no end'],
  ])('says what is wrong with %s', (source, message) => {
    expect(() => parseCss(source)).toThrow(message);
  });
});

test('splitList leaves commas inside brackets alone', () => {
  expect(splitList(':is(a, b), c[x="1"], var(--a, 2px)')).toEqual([':is(a, b)', 'c[x="1"]', 'var(--a, 2px)']);
});

test('flatten fills in the selectors and at-rules around a rule', () => {
  const { rules } = parseCss(
    '@layer x { a, b { top: 0; &:hover > i { left: 0 } @media print { top: 1px } u { top: 2px } } }',
  );
  expect(flatten(rules).map(({ selectors, atRules }) => [selectors, atRules])).toEqual([
    [['a', 'b'], ['@layer x']],
    [['a:hover > i', 'b:hover > i'], ['@layer x']],
    [
      ['a', 'b'],
      ['@layer x', '@media print'],
    ],
    [['a u', 'b u'], ['@layer x']],
  ]);
});
